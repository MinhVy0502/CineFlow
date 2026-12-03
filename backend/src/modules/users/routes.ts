import { Router } from "express";
import type { PrismaClient } from "../../generated/prisma/client.js";
import type { AuthConfig } from "../../config/env.js";
import { ApiError } from "../../common/api-error.js";
import { authenticate } from "../../middlewares/auth.js";
import { serializeUserProfile, userProfileSelect } from "./presenter.js";

export interface UserRoutesDependencies {
  db: PrismaClient;
  authConfig: AuthConfig;
  getNow?: () => Date;
}

export function createUserRoutes({
  db,
  authConfig,
  getNow,
}: UserRoutesDependencies): Router {
  const router = Router();
  const requireAuth = authenticate({ db, authConfig, getNow });

  router.get("/me", requireAuth, async (req, res, next) => {
    try {
      const userId = req.auth?.userId;
      if (!userId) {
        return next(
          new ApiError(401, "AUTH_REQUIRED", "Vui lòng đăng nhập để tiếp tục."),
        );
      }
      const user = await db.user.findUnique({
        where: { id: userId },
        select: userProfileSelect,
      });
      if (!user) {
        return next(
          new ApiError(401, "AUTH_REQUIRED", "Tài khoản không tồn tại."),
        );
      }
      if (user.status !== "ACTIVE") {
        return next(
          new ApiError(
            403,
            "ACCOUNT_INACTIVE",
            "Tài khoản của bạn đã bị khóa.",
          ),
        );
      }
      return res.json(serializeUserProfile(user));
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
