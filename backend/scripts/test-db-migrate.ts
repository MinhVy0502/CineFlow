import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { loadTestDatabase } from "../test/support/database-env.js";
const require = createRequire(import.meta.url);
loadTestDatabase();
const result = spawnSync(
  process.execPath,
  [require.resolve("prisma/build/index.js"), "migrate", "deploy"],
  {
    env: process.env,
    stdio: "inherit",
  },
);
if (result.error) throw new Error("Không thể chạy Prisma migrate cho DB test.");
process.exitCode = result.status ?? 1;
