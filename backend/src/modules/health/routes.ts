import { Router } from "express";
import { checkReadiness } from "./service.js";

export const healthRoutes = Router();
healthRoutes.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
healthRoutes.get("/live", (_req, res) => {
  res.json({ status: "ok" });
});
healthRoutes.get("/ready", async (_req, res) => {
  res.json(await checkReadiness());
});
