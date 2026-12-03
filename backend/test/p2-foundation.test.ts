import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { readAdminSeedConfig, readAuthConfig } from "../src/config/env.js";
import {
  JwtVerificationError,
  sha256Hex,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "../src/common/jwt.js";
import {
  LOCK_ORDER,
  isRetryablePgError,
  withTransactionRetry,
} from "../src/common/transaction.js";
import { handleError } from "../src/middlewares/errors.js";
import {
  CSRF_COOKIE_NAME,
  authenticate,
  authorizeRole,
  issueCsrfToken,
  parseCookies,
  requireAllowedOrigin,
  requireCsrf,
  verifyCsrfTokenSignature,
} from "../src/middlewares/auth.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../src/middlewares/validate.js";
import type { PrismaClient } from "../src/generated/prisma/client.js";

const TEST_SECRET = "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6";
const USER_ID = "11111111-1111-4111-8111-111111111111";
const SESSION_ID = "22222222-2222-4222-8222-222222222222";
const FAMILY_ID = "33333333-3333-4333-8333-333333333333";
const ORIGIN = "http://localhost:5173";

const authConfig = readAuthConfig({
  JWT_ACCESS_SECRET: TEST_SECRET,
});

describe("P2-00 env & auth/seed config", () => {
  it("applies default JWT/CSRF values when optional secrets are omitted", () => {
    expect(authConfig).toEqual({
      JWT_ACCESS_SECRET: TEST_SECRET,
      JWT_REFRESH_SECRET: TEST_SECRET,
      CSRF_SECRET: TEST_SECRET,
      JWT_ISSUER: "cineflow-api",
      JWT_AUDIENCE: "cineflow-web",
      JWT_ACCESS_TTL_SECONDS: 900,
      JWT_REFRESH_TTL_SECONDS: 604800,
      COOKIE_SECURE: false,
    });
  });

  it("rejects short JWT_ACCESS_SECRET", () => {
    expect(() => readAuthConfig({ JWT_ACCESS_SECRET: "short" })).toThrow(
      /JWT_ACCESS_SECRET/,
    );
  });

  it("reads optional ADMIN seed config safely", () => {
    expect(readAdminSeedConfig({})).toBeNull();
    expect(
      readAdminSeedConfig({
        ADMIN_SEED_EMAIL: "  ADMIN@Example.com ",
        ADMIN_SEED_PASSWORD: "password123",
      }),
    ).toEqual({
      email: "admin@example.com",
      password: "password123",
      fullName: "Quản trị viên CineFlow",
    });
  });
});

describe("P2-00 jwt helpers", () => {
  it("signs and verifies access & refresh tokens with zero leeway", async () => {
    const issuedAt = new Date("2026-12-01T00:00:00.000Z");
    const accessToken = await signAccessToken(
      { userId: USER_ID, role: "ADMIN", familyId: FAMILY_ID },
      authConfig,
      issuedAt,
    );
    const verifiedAccess = await verifyAccessToken(
      accessToken,
      authConfig,
      new Date(issuedAt.getTime() + 60_000),
    );
    expect(verifiedAccess).toEqual({
      userId: USER_ID,
      role: "ADMIN",
      familyId: FAMILY_ID,
    });

    await expect(
      verifyAccessToken(
        accessToken,
        authConfig,
        new Date(issuedAt.getTime() + 900_000),
      ),
    ).rejects.toMatchObject({ reason: "EXPIRED" });

    const { token: refreshToken } = await signRefreshToken(
      { userId: USER_ID, sessionId: SESSION_ID, familyId: FAMILY_ID },
      authConfig,
      issuedAt,
    );
    expect(
      await verifyRefreshToken(refreshToken, authConfig, issuedAt),
    ).toEqual({
      userId: USER_ID,
      sessionId: SESSION_ID,
      familyId: FAMILY_ID,
    });

    await expect(
      verifyAccessToken(refreshToken, authConfig, issuedAt),
    ).rejects.toBeInstanceOf(JwtVerificationError);

    const unsignedToken = [
      Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString(
        "base64url",
      ),
      Buffer.from(
        JSON.stringify({
          sub: USER_ID,
          role: "ADMIN",
          familyId: FAMILY_ID,
          typ: "access",
          iss: authConfig.JWT_ISSUER,
          aud: authConfig.JWT_AUDIENCE,
        }),
      ).toString("base64url"),
      "",
    ].join(".");
    await expect(
      verifyAccessToken(unsignedToken, authConfig, issuedAt),
    ).rejects.toMatchObject({ reason: "INVALID" });
  });

  it("hashes strings with SHA-256 hex", () => {
    expect(sha256Hex("cineflow")).toHaveLength(64);
  });
});

describe("P2-00 transaction retry & lock order", () => {
  it("exports canonical lock order", () => {
    expect(LOCK_ORDER).toEqual([
      "users",
      "halls",
      "showtimes",
      "bookings",
      "showtime_seats",
    ]);
  });

  it("detects PostgreSQL serialization/deadlock errors and retries at most 2 times", async () => {
    expect(isRetryablePgError({ code: "40001" })).toBe(true);
    expect(isRetryablePgError({ code: "40P01" })).toBe(true);
    expect(isRetryablePgError({ code: "P2034" })).toBe(true);
    expect(isRetryablePgError({ code: "23505" })).toBe(false);

    const txMock = vi
      .fn()
      .mockRejectedValueOnce({ code: "40001" })
      .mockRejectedValueOnce({
        meta: { driverAdapterError: { code: "40P01" } },
      })
      .mockResolvedValueOnce("ok");

    const db = { $transaction: txMock } as unknown as PrismaClient;
    await expect(withTransactionRetry(db, async () => "unused")).resolves.toBe(
      "ok",
    );
    expect(txMock).toHaveBeenCalledTimes(3);

    const failingTx = vi.fn().mockRejectedValue({ code: "40001" });
    await expect(
      withTransactionRetry(
        { $transaction: failingTx } as unknown as PrismaClient,
        async () => "never",
        { maxRetries: 10 },
      ),
    ).rejects.toEqual({ code: "40001" });
    expect(failingTx).toHaveBeenCalledTimes(3);

    const domainTx = vi.fn().mockRejectedValue(new Error("DOMAIN_CONFLICT"));
    await expect(
      withTransactionRetry(
        { $transaction: domainTx } as unknown as PrismaClient,
        async () => "never",
      ),
    ).rejects.toThrow("DOMAIN_CONFLICT");
    expect(domainTx).toHaveBeenCalledTimes(1);
  });
});

describe("P2-00 middlewares", () => {
  it("validates params, query, body into req.validated without overwriting Express 5 req.query", async () => {
    const app = express();
    app.use(express.json());
    app.post(
      "/items/:id",
      validateParams(z.object({ id: z.string().uuid() })),
      validateQuery(z.object({ page: z.coerce.number().int().min(1) })),
      validateBody(z.object({ name: z.string().trim().min(2) })),
      (req, res) => {
        res.json(req.validated);
      },
    );
    app.use(handleError);

    const res = await request(app)
      .post(`/items/${USER_ID}?page=2`)
      .send({ name: "  CineFlow  " })
      .expect(200);
    expect(res.body).toEqual({
      params: { id: USER_ID },
      query: { page: 2 },
      body: { name: "CineFlow" },
    });

    const bad = await request(app)
      .post("/items/not-a-uuid?page=2")
      .send({ name: "CineFlow" })
      .expect(400);
    expect(bad.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("enforces Origin and CSRF double-submit cookie", async () => {
    const csrf = issueCsrfToken(authConfig.CSRF_SECRET);
    expect(verifyCsrfTokenSignature(csrf, authConfig.CSRF_SECRET)).toBe(true);
    expect(parseCookies(`a=1; ${CSRF_COOKIE_NAME}=${csrf}`)).toEqual({
      a: "1",
      [CSRF_COOKIE_NAME]: csrf,
    });

    const app = express();
    app.post("/origin-only", requireAllowedOrigin(ORIGIN), (_req, res) =>
      res.status(204).end(),
    );
    app.post(
      "/csrf-only",
      requireCsrf(ORIGIN, authConfig.CSRF_SECRET),
      (_req, res) => res.status(204).end(),
    );
    app.use(handleError);

    await request(app).post("/origin-only").expect(403);
    await request(app)
      .post("/origin-only")
      .set("Origin", "https://evil.example")
      .expect(403);
    await request(app).post("/origin-only").set("Origin", ORIGIN).expect(204);

    await request(app).post("/csrf-only").set("Origin", ORIGIN).expect(403);
    await request(app)
      .post("/csrf-only")
      .set("Origin", ORIGIN)
      .set("Cookie", `${CSRF_COOKIE_NAME}=${csrf}`)
      .set("X-CSRF-Token", csrf)
      .expect(204);
  });

  it("authenticates ACTIVE users with active session and rejects LOCKED/revoked/wrong role", async () => {
    let mockRow: {
      status: "ACTIVE" | "LOCKED";
      role: "CUSTOMER" | "ADMIN";
      hasActiveSession: boolean;
    } | null = {
      status: "ACTIVE",
      role: "CUSTOMER",
      hasActiveSession: true,
    };

    const db = {
      $queryRaw: vi.fn(async () => (mockRow ? [mockRow] : [])),
    } as unknown as PrismaClient;

    const now = new Date("2026-12-01T00:00:00.000Z");
    const token = await signAccessToken(
      { userId: USER_ID, role: "CUSTOMER", familyId: FAMILY_ID },
      authConfig,
      now,
    );

    const app = express();
    app.get(
      "/me",
      authenticate({ db, authConfig, getNow: () => now }),
      (req, res) => res.json(req.auth),
    );
    app.get(
      "/admin",
      authenticate({ db, authConfig, getNow: () => now }),
      authorizeRole("ADMIN"),
      (_req, res) => res.json({ ok: true }),
    );
    app.use(handleError);

    const ok = await request(app)
      .get("/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(ok.body).toEqual({
      userId: USER_ID,
      role: "CUSTOMER",
      familyId: FAMILY_ID,
    });

    await request(app)
      .get("/admin")
      .set("Authorization", `Bearer ${token}`)
      .expect(403);

    mockRow = { status: "ACTIVE", role: "CUSTOMER", hasActiveSession: false };
    const revoked = await request(app)
      .get("/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(401);
    expect(revoked.body.error.code).toBe("TOKEN_EXPIRED");

    mockRow = { status: "LOCKED", role: "CUSTOMER", hasActiveSession: true };
    const locked = await request(app)
      .get("/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(403);
    expect(locked.body.error.code).toBe("ACCOUNT_INACTIVE");
  });
});
