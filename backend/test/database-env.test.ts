import { describe, expect, it } from "vitest";
import { validateTestUrl } from "./support/database-env.js";
describe("test database guard", () => {
  it.each([
    undefined,
    "",
    "postgresql://postgres:placeholder@localhost/CineFlow",
    "postgresql://cineflow_test:placeholder@remote/cineflow_test",
    "postgresql://cineflow_test:placeholder@localhost/cineflow_test?host=remote",
    "postgresql://cineflow_test:placeholder@localhost/cineflow_dev",
  ])("rejects unsafe target", (value) => {
    expect(() => validateTestUrl(value)).toThrow("TEST_DATABASE_URL");
  });
  it("accepts only the dedicated local role/database", () => {
    const url =
      "postgresql://cineflow_test:placeholder@localhost:5432/cineflow_test";
    expect(validateTestUrl(url)).toBe(url);
  });
});
