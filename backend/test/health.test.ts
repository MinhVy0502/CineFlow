import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { readConfig } from "../src/config/env.js";

const { query, database } = vi.hoisted(() => {
  const query = vi.fn();
  return { query, database: vi.fn(() => ({ $queryRaw: query })) };
});
vi.mock("../src/common/database.js", () => ({ database }));
const app = createApp("http://localhost:5173");

describe("F12 health", () => {
  beforeEach(() => vi.resetAllMocks());
  it("keeps liveness independent of DB", async () => {
    database.mockImplementation(() => {
      throw new Error("DB unavailable");
    });
    await request(app)
      .get("/api/v1/health/live")
      .expect(200, { status: "ok" })
      .expect("Cache-Control", "no-store");
    expect(database).not.toHaveBeenCalled();
  });
  it("queries DB on readiness and does not cache a success", async () => {
    database.mockReturnValue({ $queryRaw: query });
    query
      .mockResolvedValueOnce([{ "?column?": 1 }])
      .mockRejectedValueOnce(new Error("DB disconnected"));
    await request(app)
      .get("/api/v1/health/ready")
      .expect(200, { status: "ready", database: "up" })
      .expect("Cache-Control", "no-store");
    await request(app).get("/api/v1/health/ready").expect(503);
    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[0][0]).toEqual(["SELECT 1"]);
  });
  it("redacts DB failures and recovers on the next request", async () => {
    database.mockReturnValue({ $queryRaw: query });
    query.mockRejectedValueOnce(
      new Error("postgresql://user:secret@private-host/db\nstack trace"),
    );
    await request(app)
      .get("/api/v1/health/ready")
      .expect(503, {
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Cơ sở dữ liệu chưa sẵn sàng.",
        },
      })
      .expect("Cache-Control", "no-store");
    query.mockResolvedValueOnce([]);
    await request(app).get("/api/v1/health/ready").expect(200);
  });
});

describe("F12 startup configuration", () => {
  it.each([
    undefined,
    "",
    "not-a-url",
    "https://user:secret@example.com/db",
    "postgresql://user:secret@localhost/",
  ])(
    "rejects invalid DATABASE_URL without exposing its value",
    (DATABASE_URL) => {
      expect(() => readConfig({ DATABASE_URL })).toThrow(
        "Cấu hình không hợp lệ: DATABASE_URL",
      );
      try {
        readConfig({ DATABASE_URL });
      } catch (error) {
        expect((error as Error).message).toBe(
          "Cấu hình không hợp lệ: DATABASE_URL",
        );
      }
    },
  );
  it.each(["postgresql", "postgres"])(
    "accepts %s connection URLs",
    (scheme) => {
      const DATABASE_URL = `${scheme}://user:placeholder@localhost:5432/test`;
      expect(readConfig({ DATABASE_URL }).DATABASE_URL).toBe(DATABASE_URL);
    },
  );
});
