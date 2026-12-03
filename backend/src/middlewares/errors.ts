import type { ErrorRequestHandler } from "express";
import { ApiError } from "../common/api-error.js";

export const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const bodyErrors: Record<string, [number, string, string]> = {
    "entity.parse.failed": [400, "INVALID_JSON", "Nội dung JSON không hợp lệ."],
    "entity.too.large": [413, "BODY_TOO_LARGE", "Nội dung yêu cầu quá lớn."],
    "encoding.unsupported": [
      415,
      "UNSUPPORTED_ENCODING",
      "Mã hóa không được hỗ trợ.",
    ],
    "charset.unsupported": [
      415,
      "UNSUPPORTED_CHARSET",
      "Bảng mã không được hỗ trợ.",
    ],
  };
  const [status, code, message] =
    error instanceof ApiError
      ? [error.status, error.code, error.message]
      : (bodyErrors[error?.type] ?? [500, "INTERNAL_ERROR", "Lỗi máy chủ."]);
  res.status(status).json({ error: { code, message } });
};
