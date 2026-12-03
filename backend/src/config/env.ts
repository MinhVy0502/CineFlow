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
  DATABASE_URL: z
    .string()
    .url()
    .refine((value) => {
      const url = URL.parse(value);
      return (
        url !== null &&
        ["postgres:", "postgresql:"].includes(url.protocol) &&
        url.hostname.length > 0 &&
        url.pathname.length > 1
      );
    }),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  FRONTEND_ORIGIN: origin.default("http://localhost:5173"),
});

export function readConfig(input: NodeJS.ProcessEnv) {
  const result = schema.safeParse(input);
  if (!result.success)
    throw new Error(
      "Cấu hình không hợp lệ: " +
        [
          ...new Set(result.error.issues.map((issue) => issue.path.join("."))),
        ].join(", "),
    );
  return result.data;
}

const authSchema = z.object({
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, "JWT_ACCESS_SECRET phải có tối thiểu 32 ký tự"),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, "JWT_REFRESH_SECRET phải có tối thiểu 32 ký tự")
    .optional(),
  CSRF_SECRET: z
    .string()
    .min(32, "CSRF_SECRET phải có tối thiểu 32 ký tự")
    .optional(),
  JWT_ISSUER: z.string().trim().min(1).default("cineflow-api"),
  JWT_AUDIENCE: z.string().trim().min(1).default("cineflow-web"),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().positive().default(604800),
  COOKIE_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

export interface AuthConfig {
  JWT_ACCESS_SECRET: string;
  JWT_REFRESH_SECRET: string;
  CSRF_SECRET: string;
  JWT_ISSUER: string;
  JWT_AUDIENCE: string;
  JWT_ACCESS_TTL_SECONDS: number;
  JWT_REFRESH_TTL_SECONDS: number;
  COOKIE_SECURE: boolean;
}

export function readAuthConfig(input: NodeJS.ProcessEnv): AuthConfig {
  const result = authSchema.safeParse(input);
  if (!result.success) {
    throw new Error(
      "Cấu hình Auth không hợp lệ: " +
        [
          ...new Set(result.error.issues.map((issue) => issue.path.join("."))),
        ].join(", "),
    );
  }
  const parsed = result.data;
  return {
    JWT_ACCESS_SECRET: parsed.JWT_ACCESS_SECRET,
    JWT_REFRESH_SECRET: parsed.JWT_REFRESH_SECRET ?? parsed.JWT_ACCESS_SECRET,
    CSRF_SECRET: parsed.CSRF_SECRET ?? parsed.JWT_ACCESS_SECRET,
    JWT_ISSUER: parsed.JWT_ISSUER,
    JWT_AUDIENCE: parsed.JWT_AUDIENCE,
    JWT_ACCESS_TTL_SECONDS: parsed.JWT_ACCESS_TTL_SECONDS,
    JWT_REFRESH_TTL_SECONDS: parsed.JWT_REFRESH_TTL_SECONDS,
    COOKIE_SECURE: parsed.COOKIE_SECURE,
  };
}

const adminSeedSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8),
  fullName: z.string().trim().min(1).default("Quản trị viên CineFlow"),
});

export interface AdminSeedConfig {
  email: string;
  password: string;
  fullName: string;
}

export function readAdminSeedConfig(
  input: NodeJS.ProcessEnv,
): AdminSeedConfig | null {
  const rawEmail = input.ADMIN_SEED_EMAIL?.trim();
  const rawPassword = input.ADMIN_SEED_PASSWORD;
  if (!rawEmail && !rawPassword) {
    return null;
  }
  const result = adminSeedSchema.safeParse({
    email: rawEmail ?? "",
    password: rawPassword ?? "",
    fullName: input.ADMIN_SEED_FULL_NAME?.trim() || undefined,
  });
  if (!result.success) {
    throw new Error(
      "Cấu hình ADMIN_SEED không hợp lệ: " +
        [
          ...new Set(result.error.issues.map((issue) => issue.path.join("."))),
        ].join(", "),
    );
  }
  return result.data;
}
