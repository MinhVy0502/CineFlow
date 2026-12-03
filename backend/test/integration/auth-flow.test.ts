import { randomUUID } from "node:crypto";
import argon2 from "argon2";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { database } from "../../src/common/database.js";
import { sha256Hex } from "../../src/common/jwt.js";
import { readAuthConfig } from "../../src/config/env.js";
import {
  CSRF_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from "../../src/middlewares/auth.js";

const ORIGIN = "http://localhost:5173";
const db = database();
const authConfig = readAuthConfig({
  ...process.env,
  JWT_ACCESS_SECRET:
    process.env.JWT_ACCESS_SECRET ??
    "cineflow-integration-test-jwt-secret-min-32-chars",
});
const createdUserIds: string[] = [];

function uniqueEmail(tag: string): string {
  return `auth-${tag}-${randomUUID()}@example.test`;
}

function extractCookies(setCookieHeader: string[] | string | undefined): {
  rawCookies: string[];
  cookiePairHeader: string;
  refreshCookieRaw?: string;
  csrfCookieRaw?: string;
  refreshValue?: string;
  csrfValue?: string;
} {
  const rawCookies = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  const pairs: string[] = [];
  let refreshCookieRaw: string | undefined;
  let csrfCookieRaw: string | undefined;
  let refreshValue: string | undefined;
  let csrfValue: string | undefined;

  for (const item of rawCookies) {
    const firstPart = item.split(";")[0] ?? "";
    const eqIndex = firstPart.indexOf("=");
    if (eqIndex <= 0) continue;
    const name = firstPart.slice(0, eqIndex).trim();
    const val = decodeURIComponent(firstPart.slice(eqIndex + 1).trim());
    if (name === REFRESH_COOKIE_NAME) {
      refreshCookieRaw = item;
      refreshValue = val;
    }
    if (name === CSRF_COOKIE_NAME) {
      csrfCookieRaw = item;
      csrfValue = val;
    }
    if (val) pairs.push(`${name}=${encodeURIComponent(val)}`);
  }

  return {
    rawCookies,
    cookiePairHeader: pairs.join("; "),
    refreshCookieRaw,
    csrfCookieRaw,
    refreshValue,
    csrfValue,
  };
}

describe("FR-01/FR-02 real PostgreSQL Auth lifecycle (A01, A04-A09, A12)", () => {
  beforeAll(async () => {
    const result = await db.$queryRaw<
      Array<{ db: string; role: string }>
    >`SELECT current_database() AS db, current_user AS role`;
    expect(result).toEqual([{ db: "cineflow_test", role: "cineflow_test" }]);
  });

  afterAll(async () => {
    try {
      if (createdUserIds.length > 0) {
        await db.refreshSession.deleteMany({
          where: { userId: { in: createdUserIds } },
        });
        await db.user.deleteMany({
          where: { id: { in: createdUserIds } },
        });
      }
    } finally {
      await db.$disconnect();
    }
  });

  it("registers CUSTOMER (ignoring client role spoofing), prevents duplicate email, and serves GET /me (FR-01, A12)", async () => {
    const app = createApp(ORIGIN, { db, authConfig });
    const email = uniqueEmail("register");

    await request(app)
      .post("/api/v1/auth/register")
      .send({
        fullName: "Khách Test",
        email,
        password: "Password123!",
      })
      .expect(403);

    const regRes = await request(app)
      .post("/api/v1/auth/register")
      .set("Origin", ORIGIN)
      .send({
        fullName: "  Nguyễn Văn Khách  ",
        email: `  ${email.toUpperCase()} `,
        password: "Password123!",
        role: "ADMIN",
      })
      .expect(201);

    createdUserIds.push(regRes.body.user.id);
    expect(regRes.body.accessToken).toEqual(expect.any(String));
    expect(regRes.body.expiresInSeconds).toBe(
      authConfig.JWT_ACCESS_TTL_SECONDS,
    );
    expect(regRes.body.user).toMatchObject({
      fullName: "Nguyễn Văn Khách",
      email,
      role: "CUSTOMER",
      status: "ACTIVE",
    });
    expect("passwordHash" in regRes.body.user).toBe(false);

    const parsed = extractCookies(regRes.headers["set-cookie"]);
    expect(parsed.refreshCookieRaw).toContain("HttpOnly");
    expect(parsed.refreshCookieRaw).toContain("SameSite=Lax");
    expect(parsed.refreshCookieRaw).toContain("Path=/api/v1/auth");
    expect(parsed.refreshValue).toBeTruthy();

    const dbUser = await db.user.findUniqueOrThrow({
      where: { id: regRes.body.user.id },
    });
    expect(dbUser.role).toBe("CUSTOMER");
    expect(dbUser.passwordHash).toMatch(/^\$argon2id\$/);

    const sessions = await db.refreshSession.findMany({
      where: { userId: dbUser.id },
    });
    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.parentId).toBeNull();
    expect(sessions[0]?.tokenHash).toBe(sha256Hex(parsed.refreshValue!));

    const dupRes = await request(app)
      .post("/api/v1/auth/register")
      .set("Origin", ORIGIN)
      .send({
        fullName: "Duplicate User",
        email,
        password: "Password123!",
      })
      .expect(409);
    expect(dupRes.body.error.code).toBe("EMAIL_EXISTS");

    const meRes = await request(app)
      .get("/api/v1/me")
      .set("Authorization", `Bearer ${regRes.body.accessToken}`)
      .expect(200);
    expect(meRes.body).toMatchObject({
      id: regRes.body.user.id,
      email,
      role: "CUSTOMER",
    });
  });

  it("enforces A01 login rules for wrong password, LOCKED account, and valid ADMIN", async () => {
    const app = createApp(ORIGIN, { db, authConfig });
    const adminPassword = "AdminPassword123!";
    const lockedPassword = "LockedPassword123!";
    const [adminHash, lockedHash] = await Promise.all([
      argon2.hash(adminPassword, { type: argon2.argon2id }),
      argon2.hash(lockedPassword, { type: argon2.argon2id }),
    ]);

    const adminUser = await db.user.create({
      data: {
        fullName: "Quản trị test",
        email: uniqueEmail("admin"),
        passwordHash: adminHash,
        role: "ADMIN",
        status: "ACTIVE",
      },
    });
    const lockedUser = await db.user.create({
      data: {
        fullName: "Tài khoản khóa",
        email: uniqueEmail("locked"),
        passwordHash: lockedHash,
        role: "CUSTOMER",
        status: "LOCKED",
      },
    });
    createdUserIds.push(adminUser.id, lockedUser.id);

    const wrongPass = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", ORIGIN)
      .send({ email: adminUser.email, password: "wrong-password" })
      .expect(401);
    expect(wrongPass.body.error.code).toBe("INVALID_CREDENTIALS");
    expect(
      await db.refreshSession.count({ where: { userId: adminUser.id } }),
    ).toBe(0);

    const lockedRes = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", ORIGIN)
      .send({ email: lockedUser.email, password: lockedPassword })
      .expect(403);
    expect(lockedRes.body.error.code).toBe("ACCOUNT_INACTIVE");
    expect(
      await db.refreshSession.count({ where: { userId: lockedUser.id } }),
    ).toBe(0);

    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", ORIGIN)
      .send({ email: adminUser.email, password: adminPassword })
      .expect(200);
    expect(loginRes.body.user.role).toBe("ADMIN");
    expect(
      await db.refreshSession.count({ where: { userId: adminUser.id } }),
    ).toBe(1);
  });

  it("rotates refresh tokens atomically and revokes reused family while keeping other device family (A04, A05, A06, A08, A09)", async () => {
    const app = createApp(ORIGIN, { db, authConfig });
    const email = uniqueEmail("rotate");
    const password = "Password123!";

    const regRes = await request(app)
      .post("/api/v1/auth/register")
      .set("Origin", ORIGIN)
      .send({ fullName: "Device One User", email, password })
      .expect(201);
    createdUserIds.push(regRes.body.user.id);

    const csrfRes = await request(app)
      .get("/api/v1/auth/csrf")
      .set("Origin", ORIGIN)
      .expect(200);
    expect(csrfRes.headers["cache-control"]).toContain("no-store");
    const csrfToken = csrfRes.body.csrfToken as string;

    const regCookies = extractCookies(regRes.headers["set-cookie"]);
    const device1CookieHeader = `${REFRESH_COOKIE_NAME}=${encodeURIComponent(regCookies.refreshValue!)}; ${CSRF_COOKIE_NAME}=${encodeURIComponent(csrfToken)}`;

    // Second device login -> separate familyId
    const loginDevice2 = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", ORIGIN)
      .send({ email, password })
      .expect(200);
    const device2Cookies = extractCookies(loginDevice2.headers["set-cookie"]);

    // A09: missing CSRF header must reject 403 without revoking/rotating
    const noCsrf = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Origin", ORIGIN)
      .set("Cookie", device1CookieHeader)
      .expect(403);
    expect(noCsrf.body.error.code).toBe("CSRF_INVALID");

    // A04: valid refresh
    const refresh1 = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Origin", ORIGIN)
      .set("Cookie", device1CookieHeader)
      .set("X-CSRF-Token", csrfToken)
      .expect(200);
    expect(refresh1.body.accessToken).toEqual(expect.any(String));
    const rotatedCookies = extractCookies(refresh1.headers["set-cookie"]);
    expect(rotatedCookies.refreshValue).toBeTruthy();
    expect(rotatedCookies.refreshValue).not.toBe(regCookies.refreshValue);

    const device1SessionsAfterRotate = await db.refreshSession.findMany({
      where: {
        userId: regRes.body.user.id,
        NOT: { tokenHash: sha256Hex(device2Cookies.refreshValue!) },
      },
      orderBy: { createdAt: "asc" },
    });
    expect(device1SessionsAfterRotate).toHaveLength(2);
    expect(device1SessionsAfterRotate[0]?.revokedAt).not.toBeNull();
    expect(device1SessionsAfterRotate[1]?.revokedAt).toBeNull();
    expect(device1SessionsAfterRotate[1]?.parentId).toBe(
      device1SessionsAfterRotate[0]?.id,
    );

    const family1Id = device1SessionsAfterRotate[0]!.familyId;

    // A05: Two concurrent refresh requests with the SAME rotated token -> 1 success, 1 401 + whole family revoked
    const rotatedCookieHeader = `${REFRESH_COOKIE_NAME}=${encodeURIComponent(rotatedCookies.refreshValue!)}; ${CSRF_COOKIE_NAME}=${encodeURIComponent(csrfToken)}`;
    const [raceA, raceB] = await Promise.all([
      request(app)
        .post("/api/v1/auth/refresh")
        .set("Origin", ORIGIN)
        .set("Cookie", rotatedCookieHeader)
        .set("X-CSRF-Token", csrfToken),
      request(app)
        .post("/api/v1/auth/refresh")
        .set("Origin", ORIGIN)
        .set("Cookie", rotatedCookieHeader)
        .set("X-CSRF-Token", csrfToken),
    ]);
    const statuses = [raceA.status, raceB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 401]);

    const family1Final = await db.refreshSession.findMany({
      where: { familyId: family1Id },
    });
    // Root + child1 + child2 = exactly 3 (never 2 children for child1), and ALL revoked after reuse!
    expect(family1Final).toHaveLength(3);
    expect(family1Final.every((row) => row.revokedAt !== null)).toBe(true);

    // Device 2 session stays active (separate family)
    await request(app)
      .get("/api/v1/me")
      .set("Authorization", `Bearer ${loginDevice2.body.accessToken}`)
      .expect(200);

    // A08: Logout Device 2 -> clears cookie with Path, revokes family, and OLD access JWT is immediately invalid (A15-02)
    const device2LogoutHeader = `${REFRESH_COOKIE_NAME}=${encodeURIComponent(device2Cookies.refreshValue!)}; ${CSRF_COOKIE_NAME}=${encodeURIComponent(csrfToken)}`;
    const logoutRes = await request(app)
      .post("/api/v1/auth/logout")
      .set("Origin", ORIGIN)
      .set("Cookie", device2LogoutHeader)
      .set("X-CSRF-Token", csrfToken)
      .expect(204);
    const clearedSetCookies = extractCookies(
      logoutRes.headers["set-cookie"],
    ).rawCookies;
    expect(
      clearedSetCookies.some(
        (c) =>
          c.startsWith(`${REFRESH_COOKIE_NAME}=`) &&
          c.includes("Path=/api/v1/auth"),
      ),
    ).toBe(true);

    await request(app)
      .get("/api/v1/me")
      .set("Authorization", `Bearer ${loginDevice2.body.accessToken}`)
      .expect(401);

    await request(app)
      .post("/api/v1/auth/refresh")
      .set("Origin", ORIGIN)
      .set("Cookie", device2LogoutHeader)
      .set("X-CSRF-Token", csrfToken)
      .expect(401);
  });

  it("rolls back parent revocation when child insert fails cleanly (A07)", async () => {
    let shouldFail = true;
    const appWithFault = createApp(ORIGIN, {
      db,
      authConfig,
      authTestHooks: {
        onBeforeInsertChildSession() {
          if (shouldFail) {
            throw new Error("INJECTED_CHILD_INSERT_FAILURE");
          }
        },
      },
    });

    const regRes = await request(appWithFault)
      .post("/api/v1/auth/register")
      .set("Origin", ORIGIN)
      .send({
        fullName: "Rollback Check",
        email: uniqueEmail("a07"),
        password: "Password123!",
      })
      .expect(201);
    createdUserIds.push(regRes.body.user.id);

    const csrfRes = await request(appWithFault)
      .get("/api/v1/auth/csrf")
      .set("Origin", ORIGIN)
      .expect(200);
    const csrfToken = csrfRes.body.csrfToken as string;
    const regCookies = extractCookies(regRes.headers["set-cookie"]);
    const cookieHeader = `${REFRESH_COOKIE_NAME}=${encodeURIComponent(regCookies.refreshValue!)}; ${CSRF_COOKIE_NAME}=${encodeURIComponent(csrfToken)}`;

    const faultRes = await request(appWithFault)
      .post("/api/v1/auth/refresh")
      .set("Origin", ORIGIN)
      .set("Cookie", cookieHeader)
      .set("X-CSRF-Token", csrfToken)
      .expect(500);
    expect(faultRes.body.error.code).toBe("INTERNAL_ERROR");

    const sessionsAfterFault = await db.refreshSession.findMany({
      where: { userId: regRes.body.user.id },
    });
    expect(sessionsAfterFault).toHaveLength(1);
    expect(sessionsAfterFault[0]?.revokedAt).toBeNull();

    // Parent refresh token remains valid after rollback
    shouldFail = false;
    await request(appWithFault)
      .post("/api/v1/auth/refresh")
      .set("Origin", ORIGIN)
      .set("Cookie", cookieHeader)
      .set("X-CSRF-Token", csrfToken)
      .expect(200);
  });
});
