import type { Prisma, PrismaClient } from "../generated/prisma/client.js";

/**
 * Thứ tự khóa toàn cục bắt buộc cho mọi writer (F05 / F06 / P2-00).
 * Khi khóa nhiều bản ghi trong cùng bảng, phải sắp xếp theo ID tăng dần.
 */
export const LOCK_ORDER = [
  "users",
  "halls",
  "showtimes",
  "bookings",
  "showtime_seats",
] as const;

const RETRYABLE_SQLSTATES = new Set(["40001", "40P01"]);
const MAX_TRANSACTION_RETRIES = 2;

export interface TransactionRetryOptions {
  maxRetries?: number;
  isolationLevel?: Prisma.TransactionIsolationLevel;
  maxWaitMs?: number;
  timeoutMs?: number;
}

function readPgSqlState(error: unknown, depth = 0): string | undefined {
  if (!error || typeof error !== "object" || depth > 5) return undefined;
  const record = error as Record<string, unknown>;
  if (typeof record.code === "string") {
    if (RETRYABLE_SQLSTATES.has(record.code)) return record.code;
    if (record.code === "P2034") return "40001";
  }
  if (typeof record.sqlState === "string") return record.sqlState;
  const meta = record.meta as Record<string, unknown> | undefined;
  if (meta) {
    const fromAdapter = readPgSqlState(meta.driverAdapterError, depth + 1);
    if (fromAdapter) return fromAdapter;
  }
  if (record.cause) {
    return readPgSqlState(record.cause, depth + 1);
  }
  return undefined;
}

export function isRetryablePgError(error: unknown): boolean {
  const state = readPgSqlState(error);
  return state !== undefined && RETRYABLE_SQLSTATES.has(state);
}

/**
 * Chạy Prisma transaction với retry có giới hạn cho lỗi deadlock (40P01)
 * hoặc serialization failure (40001) chỉ sau khi transaction trước đã rollback hoàn toàn (A15-06).
 */
export async function withTransactionRetry<T>(
  db: PrismaClient,
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
  options: TransactionRetryOptions = {},
): Promise<T> {
  const maxRetries = Math.min(
    Math.max(options.maxRetries ?? MAX_TRANSACTION_RETRIES, 0),
    MAX_TRANSACTION_RETRIES,
  );

  for (let attempt = 0; ; attempt += 1) {
    try {
      return await db.$transaction(operation, {
        isolationLevel: options.isolationLevel,
        maxWait: options.maxWaitMs,
        timeout: options.timeoutMs,
      });
    } catch (error) {
      if (attempt >= maxRetries || !isRetryablePgError(error)) {
        throw error;
      }
    }
  }
}
