import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "dotenv";

export function validateTestUrl(value: string | undefined): string {
  const url = value ? URL.parse(value) : null;
  if (
    !url ||
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.pathname !== "/cineflow_test" ||
    url.username !== "cineflow_test" ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      "TEST_DATABASE_URL phải trỏ tới cineflow_test local bằng role cineflow_test; không nhận query/hash hoặc URL database khác.",
    );
  }
  return value!;
}

export function loadTestDatabase(): string {
  const path = fileURLToPath(new URL("../../.env.test", import.meta.url));
  const file = existsSync(path) ? parse(readFileSync(path)) : {};
  const url = validateTestUrl(
    process.env.TEST_DATABASE_URL ?? file.TEST_DATABASE_URL,
  );
  process.env.NODE_ENV = "test";
  process.env.DATABASE_URL = url;
  return url;
}
