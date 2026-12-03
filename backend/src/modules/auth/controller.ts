import type { CookieOptions, RequestHandler, Response } from "express";
import type { AuthConfig } from "../../config/env.js";
import {
  AUTH_COOKIE_PATH,
  CSRF_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  issueCsrfToken,
  parseCookies,
  verifyCsrfTokenSignature,
} from "../../middlewares/auth.js";
import type { LoginBody, RegisterBody } from "./schema.js";
import type { AuthServiceDependencies } from "./service.js";
import { createAuthService } from "./service.js";

function refreshCookieOptions(
  authConfig: AuthConfig,
  includeMaxAge: boolean,
): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: authConfig.COOKIE_SECURE,
    path: AUTH_COOKIE_PATH,
    ...(includeMaxAge
      ? { maxAge: authConfig.JWT_REFRESH_TTL_SECONDS * 1000 }
      : {}),
  };
}

function csrfCookieOptions(
  authConfig: AuthConfig,
  includeMaxAge: boolean,
): CookieOptions {
  return {
    httpOnly: false,
    sameSite: "lax",
    secure: authConfig.COOKIE_SECURE,
    path: AUTH_COOKIE_PATH,
    ...(includeMaxAge
      ? { maxAge: authConfig.JWT_REFRESH_TTL_SECONDS * 1000 }
      : {}),
  };
}

function setSessionCookies(
  res: Response,
  authConfig: AuthConfig,
  refreshToken: string,
  cookieHeader: string | undefined,
): void {
  res.cookie(
    REFRESH_COOKIE_NAME,
    refreshToken,
    refreshCookieOptions(authConfig, true),
  );
  const existingCsrf = parseCookies(cookieHeader)[CSRF_COOKIE_NAME];
  const csrfToken =
    existingCsrf &&
    verifyCsrfTokenSignature(existingCsrf, authConfig.CSRF_SECRET)
      ? existingCsrf
      : issueCsrfToken(authConfig.CSRF_SECRET);
  res.cookie(CSRF_COOKIE_NAME, csrfToken, csrfCookieOptions(authConfig, true));
}

export function createAuthController(deps: AuthServiceDependencies) {
  const service = createAuthService(deps);

  const register: RequestHandler = async (req, res, next) => {
    try {
      const body = req.validated?.body as RegisterBody;
      const result = await service.registerCustomer(body);
      setSessionCookies(
        res,
        deps.authConfig,
        result.refreshToken,
        req.headers.cookie,
      );
      return res.status(201).json({
        accessToken: result.accessToken,
        expiresInSeconds: result.expiresInSeconds,
        user: result.user,
      });
    } catch (error) {
      return next(error);
    }
  };

  const login: RequestHandler = async (req, res, next) => {
    try {
      const body = req.validated?.body as LoginBody;
      const result = await service.loginWithEmail(body);
      setSessionCookies(
        res,
        deps.authConfig,
        result.refreshToken,
        req.headers.cookie,
      );
      return res.status(200).json({
        accessToken: result.accessToken,
        expiresInSeconds: result.expiresInSeconds,
        user: result.user,
      });
    } catch (error) {
      return next(error);
    }
  };

  const csrf: RequestHandler = (req, res) => {
    res.set("Cache-Control", "no-store");
    const existingCsrf = parseCookies(req.headers.cookie)[CSRF_COOKIE_NAME];
    const csrfToken =
      existingCsrf &&
      verifyCsrfTokenSignature(existingCsrf, deps.authConfig.CSRF_SECRET)
        ? existingCsrf
        : issueCsrfToken(deps.authConfig.CSRF_SECRET);
    res.cookie(
      CSRF_COOKIE_NAME,
      csrfToken,
      csrfCookieOptions(deps.authConfig, true),
    );
    return res.status(200).json({ csrfToken });
  };

  const refresh: RequestHandler = async (req, res, next) => {
    try {
      const cookies = parseCookies(req.headers.cookie);
      const rawRefreshToken = cookies[REFRESH_COOKIE_NAME];
      const result = await service.refreshSession(rawRefreshToken);
      res.cookie(
        REFRESH_COOKIE_NAME,
        result.refreshToken,
        refreshCookieOptions(deps.authConfig, true),
      );
      return res.status(200).json({
        accessToken: result.accessToken,
        expiresInSeconds: result.expiresInSeconds,
      });
    } catch (error) {
      return next(error);
    }
  };

  const logout: RequestHandler = async (req, res, next) => {
    try {
      const cookies = parseCookies(req.headers.cookie);
      const rawRefreshToken = cookies[REFRESH_COOKIE_NAME];
      await service.logoutSession(rawRefreshToken);
      res.clearCookie(
        REFRESH_COOKIE_NAME,
        refreshCookieOptions(deps.authConfig, false),
      );
      res.clearCookie(
        CSRF_COOKIE_NAME,
        csrfCookieOptions(deps.authConfig, false),
      );
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  };

  return { register, login, csrf, refresh, logout };
}
