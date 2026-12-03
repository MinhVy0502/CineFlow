import { Router } from "express";
import type { PrismaClient } from "../../generated/prisma/client.js";
import type { AuthConfig } from "../../config/env.js";
import { requireAllowedOrigin, requireCsrf } from "../../middlewares/auth.js";
import { validateBody } from "../../middlewares/validate.js";
import { createAuthController } from "./controller.js";
import { loginBodySchema, registerBodySchema } from "./schema.js";
import type { AuthTestHooks } from "./service.js";

export interface AuthRoutesDependencies {
  db: PrismaClient;
  authConfig: AuthConfig;
  frontendOrigin: string;
  getNow?: () => Date;
  testHooks?: AuthTestHooks;
}

export function createAuthRoutes({
  db,
  authConfig,
  frontendOrigin,
  getNow,
  testHooks,
}: AuthRoutesDependencies): Router {
  const router = Router();
  const controller = createAuthController({
    db,
    authConfig,
    getNow,
    testHooks,
  });

  router.post(
    "/register",
    requireAllowedOrigin(frontendOrigin),
    validateBody(registerBodySchema),
    controller.register,
  );
  router.post(
    "/login",
    requireAllowedOrigin(frontendOrigin),
    validateBody(loginBodySchema),
    controller.login,
  );
  router.get("/csrf", requireAllowedOrigin(frontendOrigin), controller.csrf);
  router.post(
    "/refresh",
    requireCsrf(frontendOrigin, authConfig.CSRF_SECRET),
    controller.refresh,
  );
  router.post(
    "/logout",
    requireCsrf(frontendOrigin, authConfig.CSRF_SECRET),
    controller.logout,
  );

  return router;
}
