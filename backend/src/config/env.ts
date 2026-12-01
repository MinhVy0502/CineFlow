import { z } from "zod";

const origin = z
  .string()
  .url()
  .refine((value) => {
    const url = URL.parse(value);
    return (
      url !== null &&
      ["http:", "https:"].includes(url.protocol) &&
      value === url.origin
    );
  }, "Cần origin HTTP(S) không kèm đường dẫn");

const schema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  FRONTEND_ORIGIN: origin.default("http://localhost:5173"),
});

export function readConfig(input: NodeJS.ProcessEnv) {
  const result = schema.safeParse(input);
  if (!result.success)
    throw new Error(
      "Cấu hình không hợp lệ: " +
        result.error.issues.map((issue) => issue.path.join(".")).join(", "),
    );
  return result.data;
}
