import { createHash, randomUUID } from "node:crypto";
import { SignJWT, errors as joseErrors, jwtVerify } from "jose";
import type { UserRole } from "../generated/prisma/enums.js";
import type { AuthConfig } from "../config/env.js";

const ALLOWED_JWT_ALG = "HS256" as const;

export interface AccessTokenClaims {
  userId: string;
  role: UserRole;
  familyId: string;
}

export interface RefreshTokenClaims {
  userId: string;
  sessionId: string;
  familyId: string;
}

export type JwtVerificationFailure = "EXPIRED" | "INVALID";

export class JwtVerificationError extends Error {
  constructor(readonly reason: JwtVerificationFailure) {
    super(reason === "EXPIRED" ? "Token đã hết hạn." : "Token không hợp lệ.");
  }
}

function encodeSecret(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export function sha256Hex(rawValue: string): string {
  return createHash("sha256").update(rawValue, "utf8").digest("hex");
}

export async function signAccessToken(
  claims: AccessTokenClaims,
  config: AuthConfig,
  nowDate = new Date(),
): Promise<string> {
  const issuedAtSec = Math.floor(nowDate.getTime() / 1000);
  return new SignJWT({
    role: claims.role,
    familyId: claims.familyId,
    typ: "access",
  })
    .setProtectedHeader({ alg: ALLOWED_JWT_ALG, typ: "JWT" })
    .setSubject(claims.userId)
    .setIssuer(config.JWT_ISSUER)
    .setAudience(config.JWT_AUDIENCE)
    .setIssuedAt(issuedAtSec)
    .setExpirationTime(issuedAtSec + config.JWT_ACCESS_TTL_SECONDS)
    .sign(encodeSecret(config.JWT_ACCESS_SECRET));
}

export async function signRefreshToken(
  claims: RefreshTokenClaims,
  config: AuthConfig,
  nowDate = new Date(),
): Promise<{ token: string; expiresAt: Date }> {
  const issuedAtSec = Math.floor(nowDate.getTime() / 1000);
  const expSec = issuedAtSec + config.JWT_REFRESH_TTL_SECONDS;
  const token = await new SignJWT({
    sid: claims.sessionId,
    familyId: claims.familyId,
    typ: "refresh",
  })
    .setProtectedHeader({ alg: ALLOWED_JWT_ALG, typ: "JWT" })
    .setJti(randomUUID())
    .setSubject(claims.userId)
    .setIssuer(config.JWT_ISSUER)
    .setAudience(config.JWT_AUDIENCE)
    .setIssuedAt(issuedAtSec)
    .setExpirationTime(expSec)
    .sign(encodeSecret(config.JWT_REFRESH_SECRET));

  return { token, expiresAt: new Date(expSec * 1000) };
}

function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

export async function verifyAccessToken(
  token: string,
  config: AuthConfig,
  currentDate = new Date(),
): Promise<AccessTokenClaims> {
  try {
    const { payload } = await jwtVerify(
      token,
      encodeSecret(config.JWT_ACCESS_SECRET),
      {
        algorithms: [ALLOWED_JWT_ALG],
        issuer: config.JWT_ISSUER,
        audience: config.JWT_AUDIENCE,
        typ: "JWT",
        clockTolerance: 0,
        currentDate,
      },
    );
    if (
      payload.typ !== "access" ||
      !isUuid(payload.sub) ||
      !isUuid(payload.familyId) ||
      (payload.role !== "CUSTOMER" && payload.role !== "ADMIN")
    ) {
      throw new JwtVerificationError("INVALID");
    }
    return {
      userId: payload.sub,
      role: payload.role,
      familyId: payload.familyId,
    };
  } catch (error) {
    if (error instanceof JwtVerificationError) throw error;
    if (error instanceof joseErrors.JWTExpired) {
      throw new JwtVerificationError("EXPIRED");
    }
    throw new JwtVerificationError("INVALID");
  }
}

export async function verifyRefreshToken(
  token: string,
  config: AuthConfig,
  currentDate = new Date(),
): Promise<RefreshTokenClaims> {
  try {
    const { payload } = await jwtVerify(
      token,
      encodeSecret(config.JWT_REFRESH_SECRET),
      {
        algorithms: [ALLOWED_JWT_ALG],
        issuer: config.JWT_ISSUER,
        audience: config.JWT_AUDIENCE,
        typ: "JWT",
        clockTolerance: 0,
        currentDate,
      },
    );
    if (
      payload.typ !== "refresh" ||
      !isUuid(payload.sub) ||
      !isUuid(payload.sid) ||
      !isUuid(payload.familyId)
    ) {
      throw new JwtVerificationError("INVALID");
    }
    return {
      userId: payload.sub,
      sessionId: payload.sid,
      familyId: payload.familyId,
    };
  } catch (error) {
    if (error instanceof JwtVerificationError) throw error;
    if (error instanceof joseErrors.JWTExpired) {
      throw new JwtVerificationError("EXPIRED");
    }
    throw new JwtVerificationError("INVALID");
  }
}
