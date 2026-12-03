import { randomUUID } from "node:crypto";
import argon2 from "argon2";
import type {
  Prisma,
  PrismaClient,
  UserRole,
  UserStatus,
} from "../../generated/prisma/client.js";
import type { AuthConfig } from "../../config/env.js";
import { ApiError } from "../../common/api-error.js";
import {
  JwtVerificationError,
  sha256Hex,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../../common/jwt.js";
import { withTransactionRetry } from "../../common/transaction.js";
import {
  type SerializedUserProfile,
  serializeUserProfile,
  userProfileSelect,
} from "../users/presenter.js";
import type { LoginBody, RegisterBody } from "./schema.js";

export interface AuthSessionResult {
  accessToken: string;
  expiresInSeconds: number;
  refreshToken: string;
  user: SerializedUserProfile;
}

export interface RefreshResult {
  accessToken: string;
  expiresInSeconds: number;
  refreshToken: string;
}

export interface AuthTestHooks {
  onBeforeInsertChildSession?: () => void;
}

export interface AuthServiceDependencies {
  db: PrismaClient;
  authConfig: AuthConfig;
  getNow?: () => Date;
  testHooks?: AuthTestHooks;
}

type RefreshOutcome =
  | {
      kind: "OK";
      accessToken: string;
      expiresInSeconds: number;
      refreshToken: string;
    }
  | { kind: "LOCKED" }
  | { kind: "INVALID" }
  | { kind: "REUSED" }
  | { kind: "EXPIRED" };

function isPrismaUniqueError(error: unknown, fieldHint?: string): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as Record<string, unknown>;
  if (record.code !== "P2002") return false;
  if (!fieldHint) return true;
  const meta = record.meta as Record<string, unknown> | undefined;
  const target = Array.isArray(meta?.target)
    ? meta.target.join(",")
    : String(meta?.target ?? "");
  return target.includes(fieldHint) || target === "";
}

async function resolveNow(
  tx: Prisma.TransactionClient,
  getNow?: () => Date,
): Promise<Date> {
  if (getNow) return getNow();
  const rows = await tx.$queryRaw<
    Array<{ now: Date }>
  >`SELECT clock_timestamp() AS now`;
  return rows[0]?.now ?? new Date();
}

export function createAuthService({
  db,
  authConfig,
  getNow,
  testHooks,
}: AuthServiceDependencies) {
  let dummyHashPromise: Promise<string> | undefined;

  async function verifyDummyPassword(password: string): Promise<void> {
    dummyHashPromise ??= argon2.hash("cineflow-timing-guard-placeholder", {
      type: argon2.argon2id,
    });
    const hash = await dummyHashPromise;
    await argon2.verify(hash, password).catch(() => false);
  }

  async function issueRootSession(
    tx: Prisma.TransactionClient,
    user: { id: string; role: UserRole },
    now: Date,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const familyId = randomUUID();
    const sessionId = randomUUID();
    const [{ token: refreshToken, expiresAt }, accessToken] = await Promise.all(
      [
        signRefreshToken(
          { userId: user.id, sessionId, familyId },
          authConfig,
          now,
        ),
        signAccessToken(
          { userId: user.id, role: user.role, familyId },
          authConfig,
          now,
        ),
      ],
    );

    await tx.refreshSession.create({
      data: {
        id: sessionId,
        userId: user.id,
        familyId,
        parentId: null,
        tokenHash: sha256Hex(refreshToken),
        createdAt: now,
        expiresAt,
        updatedAt: now,
      },
    });

    return { accessToken, refreshToken };
  }

  return {
    async registerCustomer(input: RegisterBody): Promise<AuthSessionResult> {
      const existing = await db.user.findUnique({
        where: { email: input.email },
        select: { id: true },
      });
      if (existing) {
        throw new ApiError(409, "EMAIL_EXISTS", "Email đã được sử dụng.");
      }

      const passwordHash = await argon2.hash(input.password, {
        type: argon2.argon2id,
      });

      try {
        return await withTransactionRetry(db, async (tx) => {
          const now = await resolveNow(tx, getNow);
          const user = await tx.user.create({
            data: {
              fullName: input.fullName,
              email: input.email,
              passwordHash,
              role: "CUSTOMER",
              status: "ACTIVE",
              createdAt: now,
              updatedAt: now,
            },
            select: userProfileSelect,
          });

          const { accessToken, refreshToken } = await issueRootSession(
            tx,
            { id: user.id, role: user.role },
            now,
          );

          return {
            accessToken,
            expiresInSeconds: authConfig.JWT_ACCESS_TTL_SECONDS,
            refreshToken,
            user: serializeUserProfile(user),
          };
        });
      } catch (error) {
        if (isPrismaUniqueError(error, "email")) {
          throw new ApiError(409, "EMAIL_EXISTS", "Email đã được sử dụng.");
        }
        throw error;
      }
    },

    async loginWithEmail(input: LoginBody): Promise<AuthSessionResult> {
      const account = await db.user.findUnique({
        where: { email: input.email },
        select: { id: true, passwordHash: true },
      });

      if (!account || !account.passwordHash) {
        await verifyDummyPassword(input.password);
        throw new ApiError(
          401,
          "INVALID_CREDENTIALS",
          "Email hoặc mật khẩu không đúng.",
        );
      }

      const passwordValid = await argon2.verify(
        account.passwordHash,
        input.password,
      );
      if (!passwordValid) {
        throw new ApiError(
          401,
          "INVALID_CREDENTIALS",
          "Email hoặc mật khẩu không đúng.",
        );
      }

      return withTransactionRetry(db, async (tx) => {
        const now = await resolveNow(tx, getNow);
        const lockedRows = await tx.$queryRaw<
          Array<{ id: string; role: UserRole; status: UserStatus }>
        >`
          SELECT id, role, status
          FROM users
          WHERE id = ${account.id}::uuid
          FOR UPDATE
        `;
        const locked = lockedRows[0];
        if (!locked) {
          throw new ApiError(
            401,
            "INVALID_CREDENTIALS",
            "Email hoặc mật khẩu không đúng.",
          );
        }
        if (locked.status !== "ACTIVE") {
          throw new ApiError(
            403,
            "ACCOUNT_INACTIVE",
            "Tài khoản của bạn đã bị khóa.",
          );
        }

        const profile = await tx.user.findUniqueOrThrow({
          where: { id: locked.id },
          select: userProfileSelect,
        });

        const { accessToken, refreshToken } = await issueRootSession(
          tx,
          { id: profile.id, role: profile.role },
          now,
        );

        return {
          accessToken,
          expiresInSeconds: authConfig.JWT_ACCESS_TTL_SECONDS,
          refreshToken,
          user: serializeUserProfile(profile),
        };
      });
    },

    async refreshSession(
      rawRefreshToken: string | undefined,
    ): Promise<RefreshResult> {
      if (!rawRefreshToken) {
        throw new ApiError(
          401,
          "AUTH_REQUIRED",
          "Vui lòng đăng nhập để tiếp tục.",
        );
      }

      const verifyTime = getNow ? getNow() : new Date();
      let claims;
      try {
        claims = await verifyRefreshToken(
          rawRefreshToken,
          authConfig,
          verifyTime,
        );
      } catch (error) {
        if (error instanceof JwtVerificationError) {
          throw new ApiError(
            401,
            "TOKEN_EXPIRED",
            "Phiên làm mới đã hết hạn hoặc không hợp lệ.",
          );
        }
        throw error;
      }

      const incomingTokenHash = sha256Hex(rawRefreshToken);

      const outcome = await withTransactionRetry<RefreshOutcome>(
        db,
        async (tx) => {
          const now = await resolveNow(tx, getNow);

          const userRows = await tx.$queryRaw<
            Array<{ id: string; role: UserRole; status: UserStatus }>
          >`
            SELECT id, role, status
            FROM users
            WHERE id = ${claims.userId}::uuid
            FOR UPDATE
          `;
          const user = userRows[0];
          if (!user) return { kind: "INVALID" };

          const sessionRows = await tx.$queryRaw<
            Array<{
              id: string;
              userId: string;
              familyId: string;
              tokenHash: string;
              revokedAt: Date | null;
              expiresAt: Date;
            }>
          >`
            SELECT
              id,
              user_id AS "userId",
              family_id AS "familyId",
              token_hash AS "tokenHash",
              revoked_at AS "revokedAt",
              expires_at AS "expiresAt"
            FROM refresh_sessions
            WHERE id = ${claims.sessionId}::uuid
            FOR UPDATE
          `;
          const session = sessionRows[0];

          if (user.status !== "ACTIVE") {
            await tx.refreshSession.updateMany({
              where: { userId: user.id, revokedAt: null },
              data: { revokedAt: now, updatedAt: now },
            });
            return { kind: "LOCKED" };
          }

          if (
            !session ||
            session.userId !== claims.userId ||
            session.familyId !== claims.familyId ||
            session.tokenHash !== incomingTokenHash
          ) {
            return { kind: "INVALID" };
          }

          if (session.revokedAt !== null) {
            // A15-01: Token reuse commits full family revocation before failing with 401.
            await tx.refreshSession.updateMany({
              where: { familyId: session.familyId, revokedAt: null },
              data: { revokedAt: now, updatedAt: now },
            });
            return { kind: "REUSED" };
          }

          if (session.expiresAt.getTime() <= now.getTime()) {
            return { kind: "EXPIRED" };
          }

          await tx.refreshSession.update({
            where: { id: session.id },
            data: { revokedAt: now, updatedAt: now },
          });

          testHooks?.onBeforeInsertChildSession?.();

          const childSessionId = randomUUID();
          const [{ token: nextRefreshToken, expiresAt }, nextAccessToken] =
            await Promise.all([
              signRefreshToken(
                {
                  userId: user.id,
                  sessionId: childSessionId,
                  familyId: session.familyId,
                },
                authConfig,
                now,
              ),
              signAccessToken(
                {
                  userId: user.id,
                  role: user.role,
                  familyId: session.familyId,
                },
                authConfig,
                now,
              ),
            ]);

          await tx.refreshSession.create({
            data: {
              id: childSessionId,
              userId: user.id,
              familyId: session.familyId,
              parentId: session.id,
              tokenHash: sha256Hex(nextRefreshToken),
              createdAt: now,
              expiresAt,
              updatedAt: now,
            },
          });

          return {
            kind: "OK",
            accessToken: nextAccessToken,
            expiresInSeconds: authConfig.JWT_ACCESS_TTL_SECONDS,
            refreshToken: nextRefreshToken,
          };
        },
      );

      if (outcome.kind === "LOCKED") {
        throw new ApiError(
          403,
          "ACCOUNT_INACTIVE",
          "Tài khoản của bạn đã bị khóa.",
        );
      }
      if (outcome.kind !== "OK") {
        throw new ApiError(
          401,
          "TOKEN_EXPIRED",
          "Phiên làm mới đã hết hạn hoặc không hợp lệ, vui lòng đăng nhập lại.",
        );
      }

      return {
        accessToken: outcome.accessToken,
        expiresInSeconds: outcome.expiresInSeconds,
        refreshToken: outcome.refreshToken,
      };
    },

    async logoutSession(rawRefreshToken: string | undefined): Promise<void> {
      if (!rawRefreshToken) {
        throw new ApiError(
          401,
          "AUTH_REQUIRED",
          "Vui lòng đăng nhập để tiếp tục.",
        );
      }

      const verifyTime = getNow ? getNow() : new Date();
      let claims;
      try {
        claims = await verifyRefreshToken(
          rawRefreshToken,
          authConfig,
          verifyTime,
        );
      } catch (error) {
        if (error instanceof JwtVerificationError) {
          throw new ApiError(
            401,
            "TOKEN_EXPIRED",
            "Phiên đăng nhập đã hết hạn hoặc không hợp lệ.",
          );
        }
        throw error;
      }

      const incomingTokenHash = sha256Hex(rawRefreshToken);

      await withTransactionRetry(db, async (tx) => {
        const now = await resolveNow(tx, getNow);
        const session = await tx.refreshSession.findUnique({
          where: { id: claims.sessionId },
          select: {
            id: true,
            userId: true,
            familyId: true,
            tokenHash: true,
          },
        });
        if (
          !session ||
          session.userId !== claims.userId ||
          session.familyId !== claims.familyId ||
          session.tokenHash !== incomingTokenHash
        ) {
          throw new ApiError(
            401,
            "AUTH_REQUIRED",
            "Phiên đăng nhập không hợp lệ.",
          );
        }

        await tx.refreshSession.updateMany({
          where: {
            userId: session.userId,
            familyId: session.familyId,
            revokedAt: null,
          },
          data: { revokedAt: now, updatedAt: now },
        });
      });
    },
  };
}
