import type { UserRole } from "../generated/prisma/enums.js";

export interface AuthContext {
  userId: string;
  role: UserRole;
  familyId: string;
}

export interface ValidatedRequestData {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

declare module "express-serve-static-core" {
  interface Request {
    auth?: AuthContext;
    validated?: ValidatedRequestData;
  }
}
