import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { database } from "../../src/common/database.js";

const db = database();
const ids: string[] = [];
const userData = () => {
  const id = randomUUID();
  ids.push(id);
  return {
    id,
    fullName: "F15 integration",
    email: `f15-${id}@example.test`,
    passwordHash: "test-only-not-a-login-hash",
  };
};

describe("F15 real PostgreSQL and HTTP foundation", () => {
  beforeAll(async () => {
    const result = await db.$queryRaw<
      Array<{ db: string; role: string }>
    >`SELECT current_database() AS db, current_user AS role`;
    expect(result).toEqual([{ db: "cineflow_test", role: "cineflow_test" }]);
  });
  afterAll(async () => {
    try {
      await db.refreshSession.deleteMany({ where: { userId: { in: ids } } });
      await db.user.deleteMany({ where: { id: { in: ids } } });
    } finally {
      await db.$disconnect();
    }
  });
  it("serves the real Express app via Supertest", async () => {
    await request(createApp("http://localhost:5173"))
      .get("/api/v1/ping")
      .expect(200, { message: "pong" });
  });
  it("commits a user and refresh root together", async () => {
    const user = userData();
    const familyId = randomUUID();
    await db.$transaction(async (tx) => {
      await tx.user.create({ data: user });
      await tx.refreshSession.create({
        data: {
          userId: user.id,
          familyId,
          tokenHash: randomUUID(),
          expiresAt: new Date(Date.now() + 86400000),
        },
      });
    });
    expect(await db.user.count({ where: { id: user.id } })).toBe(1);
    expect(
      await db.refreshSession.count({ where: { userId: user.id, familyId } }),
    ).toBe(1);
  });
  it("rolls back both tables when the transaction fails", async () => {
    const user = userData();
    await expect(
      db.$transaction(async (tx) => {
        await tx.user.create({ data: user });
        await tx.refreshSession.create({
          data: {
            userId: user.id,
            familyId: randomUUID(),
            tokenHash: randomUUID(),
            expiresAt: new Date(Date.now() + 86400000),
          },
        });
        throw new Error("F15 injected failure after writes");
      }),
    ).rejects.toThrow("F15 injected failure");
    expect(await db.user.count({ where: { id: user.id } })).toBe(0);
    expect(await db.refreshSession.count({ where: { userId: user.id } })).toBe(
      0,
    );
  });
  it("allows only one successor for a refresh parent under concurrent inserts", async () => {
    const user = await db.user.create({ data: userData() });
    const familyId = randomUUID();
    const expiresAt = new Date(Date.now() + 86400000);
    const parent = await db.refreshSession.create({
      data: { userId: user.id, familyId, tokenHash: randomUUID(), expiresAt },
    });
    const results = await Promise.allSettled(
      [1, 2].map(() =>
        db.refreshSession.create({
          data: {
            userId: user.id,
            familyId,
            parentId: parent.id,
            tokenHash: randomUUID(),
            expiresAt,
          },
        }),
      ),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const failure = results.find(
      (r) => r.status === "rejected",
    ) as PromiseRejectedResult;
    expect(failure.reason.code).toBe("P2002");
    expect(
      await db.refreshSession.count({ where: { parentId: parent.id } }),
    ).toBe(1);
  });
});
