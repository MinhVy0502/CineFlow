import express from "express";
import cors from "cors";
import type { PrismaClient } from "./generated/prisma/client.js";
import { ApiError } from "./common/api-error.js";
import { database } from "./common/database.js";
import { readAuthConfig, type AuthConfig } from "./config/env.js";
import { handleError } from "./middlewares/errors.js";
import { createAuthRoutes } from "./modules/auth/routes.js";
import type { AuthTestHooks } from "./modules/auth/service.js";
import { foundationRoutes } from "./modules/foundation/routes.js";
import { healthRoutes } from "./modules/health/routes.js";
import { createUserRoutes } from "./modules/users/routes.js";

export interface CreateAppOptions {
  db?: PrismaClient;
  authConfig?: AuthConfig;
  getNow?: () => Date;
  authTestHooks?: AuthTestHooks;
}

export function createApp(
  frontendOrigin: string,
  options: CreateAppOptions = {},
) {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors({ origin: [frontendOrigin], credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use("/api/v1", foundationRoutes);
  app.use("/api/v1/health", healthRoutes);

  const authConfig =
    options.authConfig ??
    (process.env.JWT_ACCESS_SECRET ? readAuthConfig(process.env) : undefined);
  const db =
    options.db ??
    (authConfig && process.env.DATABASE_URL ? database() : undefined);

  if (authConfig && db) {
    app.use(
      "/api/v1/auth",
      createAuthRoutes({
        db,
        authConfig,
        frontendOrigin,
        getNow: options.getNow,
        testHooks: options.authTestHooks,
      }),
    );
    app.use(
      "/api/v1",
      createUserRoutes({
        db,
        authConfig,
        getNow: options.getNow,
      }),
    );
  }

  app.use((_req, _res, next) =>
    next(new ApiError(404, "NOT_FOUND", "Không tìm thấy endpoint.")),
  );
  app.use(handleError);
  return app;
}
