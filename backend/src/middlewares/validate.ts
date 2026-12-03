import type { RequestHandler } from "express";
import type { z } from "zod";
import { ApiError } from "../common/api-error.js";

function formatValidationError(error: z.ZodError): string {
  const firstIssue = error.issues[0];
  if (!firstIssue) return "Dữ liệu đầu vào không hợp lệ.";
  const path = firstIssue.path.join(".");
  return path ? `${path}: ${firstIssue.message}` : firstIssue.message;
}

export function validateBody<T extends z.ZodTypeAny>(
  schema: T,
): RequestHandler {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        new ApiError(
          400,
          "VALIDATION_ERROR",
          formatValidationError(parsed.error),
        ),
      );
    }
    req.validated = { ...req.validated, body: parsed.data };
    return next();
  };
}

export function validateQuery<T extends z.ZodTypeAny>(
  schema: T,
): RequestHandler {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return next(
        new ApiError(
          400,
          "VALIDATION_ERROR",
          formatValidationError(parsed.error),
        ),
      );
    }
    req.validated = { ...req.validated, query: parsed.data };
    return next();
  };
}

export function validateParams<T extends z.ZodTypeAny>(
  schema: T,
): RequestHandler {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      return next(
        new ApiError(
          400,
          "VALIDATION_ERROR",
          formatValidationError(parsed.error),
        ),
      );
    }
    req.validated = { ...req.validated, params: parsed.data };
    return next();
  };
}
