import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { readConfig } from "../src/config/env.js";
const origin = "http://localhost:5173";
const app = createApp(origin);

describe("F09", () => {
  it("serves the versioned endpoint", async () => {
    await request(app).get("/api/v1/ping").expect(200, { message: "pong" });
  });
  it("returns the shared error envelope", async () => {
    await request(app)
      .get("/ping")
      .expect(404, {
        error: { code: "NOT_FOUND", message: "Không tìm thấy endpoint." },
      });
  });
  it("rejects malformed JSON", async () => {
    const res = await request(app)
      .post("/api/v1/ping")
      .type("json")
      .send("{")
      .expect(400);
    expect(res.body.error.code).toBe("INVALID_JSON");
  });
  it("allows credentialed frontend preflight", async () => {
    await request(app)
      .options("/api/v1/ping")
      .set("Origin", origin)
      .set("Access-Control-Request-Method", "GET")
      .expect(204)
      .expect("Access-Control-Allow-Origin", origin)
      .expect("Access-Control-Allow-Credentials", "true");
  });
  it("omits origin permission for another site", async () => {
    const res = await request(app)
      .get("/api/v1/ping")
      .set("Origin", "http://localhost:5174");
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
  it("validates port and origin on startup", () => {
    const DATABASE_URL = "postgresql://user:placeholder@localhost:5432/test";
    expect(readConfig({ DATABASE_URL })).toEqual({
      DATABASE_URL,
      PORT: 3000,
      FRONTEND_ORIGIN: origin,
    });
    expect(() => readConfig({ DATABASE_URL, PORT: "65536" })).toThrow();
    expect(() =>
      readConfig({ DATABASE_URL, FRONTEND_ORIGIN: origin + "/path" }),
    ).toThrow();
  });
});
