import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Request, RequestHandler } from "express";
import type { UserRole, UserStatus } from "../generated/prisma/enums.js";
import type { PrismaClient } from "../generated/prisma/client.js";
import type { AuthConfig } from "../config/env.js";
import { ApiError } from "../common/api-error.js";
import { JwtVerificationError, verifyAccessToken } from "../common/jwt.js";

export const AUTH_COOKIE_PATH = "/api/v1/auth";
export const REFRESH_COOKIE_NAME = "refreshToken";
export const CSRF_COOKIE_NAME = "cineflow_csrf";

export function parseCookies(
  cookieHeader: string | undefined,
): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(";")) {
    const separatorIndex = part.indexOf("=");
    if (separatorIndex <= 0) continue;
    const rawName = part.slice(0, separatorIndex).trim();
    const rawValue = part.slice(separatorIndex + 1).trim();
    if (!rawName) continue;
    try {
      result[rawName] = decodeURIComponent(rawValue);
    } catch {
      result[rawName] = rawValue;
    }
  }
  return result;
}

function signCsrfNonce(nonce: string, secret: string): string {
  return createHmac("sha256", `cineflow-csrf:${secret}`)
    .update(nonce, "utf8")
    .digest("base64url");
}

export function issueCsrfToken(secret: string): string {
  const nonce = randomBytes(24).toString("base64url");
  const signature = signCsrfNonce(nonce, secret);
  return `${nonce}.${signature}`;
}

export function verifyCsrfTokenSignature(
  token: string,
  secret: string,
): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [nonce, signature] = parts;
  if (!nonce || !signature) return false;
  const expected = signCsrfNonce(nonce, secret);
  const actualBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  return (
    actualBuf.length === expectedBuf.length &&
    timingSafeEqual(actualBuf, expectedBuf)
  );
}

function safeTokenEqual(left: string, right: string): boolean {
  const leftBuf = Buffer.from(left, "utf8");
  const rightBuf = Buffer.from(right, "utf8");
  return (
    leftBuf.length === rightBuf.length && timingSafeEqual(leftBuf, rightBuf)
  );
}

export function requireAllowedOrigin(allowedOrigin: string): RequestHandler {
  return (req, _res, next) => {
    const requestOrigin = req.get("origin");
    if (!requestOrigin || requestOrigin !== allowedOrigin) {
      return next(
        new ApiError(
          403,
          "CSRF_INVALID",
          "Origin yêu cầu không hợp lệ hoặc bị thiếu.",
        ),
      );
    }
    return next();
  };
}

export function requireCsrf(
  allowedOrigin: string,
  csrfSecret: string,
): RequestHandler {
  return (req: Request, _res, next) => {
    const requestOrigin = req.get("origin");
    if (!requestOrigin || requestOrigin !== allowedOrigin) {
      return next(
        new ApiError(
          403,
          "CSRF_INVALID",
          "Origin yêu cầu không hợp lệ hoặc bị thiếu.",
        ),
      );
    }

    const cookies = parseCookies(req.headers.cookie);
    const cookieToken = cookies[CSRF_COOKIE_NAME];
    const headerToken = req.get("x-csrf-token");

    if (
      !cookieToken ||
      !headerToken ||
      !safeTokenEqual(cookieToken, headerToken) ||
      !verifyCsrfTokenSignature(cookieToken, csrfSecret)
    ) {
      return next(
        new ApiError(
          403,
          "CSRF_INVALID",
          "CSRF token không hợp lệ hoặc bị thiếu.",
        ),
      );
    }

    return next();
  };
}

export interface AuthenticateOptions {
  db: PrismaClient;
  authConfig: AuthConfig;
  getNow?: () => Date;
}

export function authenticate({
  db,
  authConfig,
  getNow,
}: AuthenticateOptions): RequestHandler {
  return async (req, _res, next) => {
    try {
      const authHeader = req.get("authorization");
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return next(
          new ApiError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục."),
        );
      }

      const rawToken = authHeader.slice("Bearer ".length).trim();
      if (!rawToken) {
        return next(
          new ApiError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục."),
        );
      }

      const now = getNow ? getNow() : new Date();
      let claims;
      try {
        claims = await verifyAccessToken(rawToken, authConfig, now);
      } catch (error) {
        if (
          error instanceof JwtVerificationError &&
          error.reason === "EXPIRED"
        ) {
          return next(
            new ApiError(
              401,
              "TOKEN_EXPIRED",
              "Phiên đăng nhập đã hết hạn, vui lòng làm mới.",
            ),
          );
        }
        return next(
          new ApiError(401, "AUTH_REQUIRED", "Token xác thực không hợp lệ."),
        );
      }

      const rows = await db.$queryRaw<
        Array<{ status: UserStatus; role: UserRole; hasActiveSession: boolean }>
      >`
        SELECT
          u.status,
          u.role,
          EXISTS (
            SELECT 1
            FROM refresh_sessions rs
            WHERE rs.user_id = u.id
              AND rs.family_id = ${claims.familyId}::uuid
              AND rs.revoked_at IS NULL
              AND rs.expires_at > clock_timestamp()
          ) AS "hasActiveSession"
        FROM users u
        WHERE u.id = ${claims.userId}::uuid
        LIMIT 1
      `;

      const row = rows[0];
      if (!row) {
        return next(
          new ApiError(401, "AUTH_REQUIRED", "Tài khoản không tồn tại."),
        );
      }
      if (row.status !== "ACTIVE") {
        return next(
          new ApiError(
            403,
            "ACCOUNT_INACTIVE",
            "Tài khoản của bạn đã bị khóa.",
          ),
        );
      }
      if (!row.hasActiveSession) {
        return next(
          new ApiError(
            401,
            "TOKEN_EXPIRED",
            "Phiên đăng nhập đã bị thu hồi hoặc hết hạn.",
          ),
        );
      }

      req.auth = {
        userId: claims.userId,
        role: row.role,
        familyId: claims.familyId,
      };
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

export function authorizeRole(...allowedRoles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) {
      return next(
        new ApiError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục."),
      );
    }
    if (!allowedRoles.includes(req.auth.role)) {
      return next(
        new ApiError(
          403,
          "ROLE_FORBIDDEN",
          "Bạn không có quyền thực hiện thao tác này.",
        ),
      );
    }
    return next();
  };
}
