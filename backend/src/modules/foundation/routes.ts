import { Router } from "express";
export const foundationRoutes = Router();
foundationRoutes.get("/ping", (_req, res) => {
  res.json({ message: "pong" });
});
