import { database } from "../../common/database.js";
import { ApiError } from "../../common/api-error.js";

export async function checkReadiness() {
  try {
    await database().$queryRaw`SELECT 1`;
  } catch {
    throw new ApiError(
      503,
      "SERVICE_UNAVAILABLE",
      "Cơ sở dữ liệu chưa sẵn sàng.",
    );
  }
  return { status: "ready", database: "up" } as const;
}
