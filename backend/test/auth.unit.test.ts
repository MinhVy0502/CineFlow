import { describe, expect, it } from "vitest";
import { readAuthConfig } from "../src/config/env.js";
import {
  signAccessToken,
  verifyAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../src/common/jwt.js";
import {
  loginBodySchema,
  registerBodySchema,
} from "../src/modules/auth/schema.js";
import { serializeUserProfile } from "../src/modules/users/presenter.js";

const TEST_SECRET = "z9y8x7w6v5u4t3s2r1q0p9o8n7m6l5k4";
const USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const FAMILY_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const SESSION_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const authConfig = readAuthConfig({ JWT_ACCESS_SECRET: TEST_SECRET });

describe("FR-01/FR-02 auth schemas & DTO serializer", () => {
  it("normalizes email and trims fullName on register/login", () => {
    expect(
      registerBodySchema.parse({
        fullName: "  Nguyễn Văn An  ",
        email: "  USER@Example.COM ",
        password: "Password123!",
      }),
    ).toEqual({
      fullName: "Nguyễn Văn An",
      email: "user@example.com",
      password: "Password123!",
    });

    expect(
      loginBodySchema.parse({
        email: " ADMIN@CineFlow.Local ",
        password: "secret",
      }),
    ).toEqual({
      email: "admin@cineflow.local",
      password: "secret",
    });

    expect(
      registerBodySchema.safeParse({
        fullName: " ",
        email: "bad-email",
        password: "123",
      }).success,
    ).toBe(false);
  });

  it("serializes UserProfile without leaking extra credential fields", () => {
    const profile = serializeUserProfile({
      id: USER_ID,
      fullName: "Test User",
      email: "test@example.com",
      phone: null,
      avatarUrl: null,
      role: "CUSTOMER",
      status: "ACTIVE",
      createdAt: new Date("2026-12-01T00:00:00.000Z"),
      updatedAt: new Date("2026-12-01T01:00:00.000Z"),
    });
    expect(profile).toEqual({
      id: USER_ID,
      fullName: "Test User",
      email: "test@example.com",
      phone: null,
      avatarUrl: null,
      role: "CUSTOMER",
      status: "ACTIVE",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T01:00:00.000Z",
    });
    expect("passwordHash" in profile).toBe(false);
  });
});

describe("A02 / A03 JWT expiry and claim enforcement with injected clock", () => {
  it("accepts access token before exp and rejects strictly at and after exp (900s TTL)", async () => {
    const t0 = new Date("2026-12-01T12:00:00.000Z");
    const access = await signAccessToken(
      { userId: USER_ID, role: "CUSTOMER", familyId: FAMILY_ID },
      authConfig,
      t0,
    );

    const beforeExp = new Date(t0.getTime() + 899_000);
    await expect(
      verifyAccessToken(access, authConfig, beforeExp),
    ).resolves.toEqual({
      userId: USER_ID,
      role: "CUSTOMER",
      familyId: FAMILY_ID,
    });

    const atExp = new Date(t0.getTime() + 900_000);
    await expect(
      verifyAccessToken(access, authConfig, atExp),
    ).rejects.toMatchObject({
      reason: "EXPIRED",
    });
  });

  it("rejects mismatched issuer/audience and expires refresh token strictly at 7 days", async () => {
    const t0 = new Date("2026-12-01T12:00:00.000Z");
    const { token: refresh, expiresAt } = await signRefreshToken(
      { userId: USER_ID, sessionId: SESSION_ID, familyId: FAMILY_ID },
      authConfig,
      t0,
    );
    expect(expiresAt.toISOString()).toBe("2026-12-08T12:00:00.000Z");

    await expect(
      verifyRefreshToken(
        refresh,
        authConfig,
        new Date("2026-12-08T11:59:59.000Z"),
      ),
    ).resolves.toMatchObject({
      userId: USER_ID,
      sessionId: SESSION_ID,
      familyId: FAMILY_ID,
    });

    await expect(
      verifyRefreshToken(
        refresh,
        authConfig,
        new Date("2026-12-08T12:00:00.000Z"),
      ),
    ).rejects.toMatchObject({ reason: "EXPIRED" });

    const otherAudience = readAuthConfig({
      JWT_ACCESS_SECRET: TEST_SECRET,
      JWT_AUDIENCE: "wrong-audience",
    });
    await expect(
      verifyRefreshToken(refresh, otherAudience, t0),
    ).rejects.toMatchObject({ reason: "INVALID" });
  });
});
