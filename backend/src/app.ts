import express from "express";
import cors from "cors";
import { ApiError } from "./common/api-error.js";
import { handleError } from "./middlewares/errors.js";
import { foundationRoutes } from "./modules/foundation/routes.js";
import { healthRoutes } from "./modules/health/routes.js";

export function createApp(frontendOrigin: string) {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors({ origin: [frontendOrigin], credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use("/api/v1", foundationRoutes);
  app.use("/api/v1/health", healthRoutes);
  app.use((_req, _res, next) =>
    next(new ApiError(404, "NOT_FOUND", "Không tìm thấy endpoint.")),
  );
  app.use(handleError);
  return app;
}
