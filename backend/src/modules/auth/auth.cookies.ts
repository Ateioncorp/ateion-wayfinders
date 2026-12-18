import type { CookieOptions, Response } from "express";
import { env } from "@/config/env.js";
import { ACCESS_COOKIE, ACCESS_TTL_SECONDS } from "@/lib/tokens.js";
import type { SessionTokens } from "./auth.types.js";

export const REFRESH_COOKIE = "wf_refresh";
export const SESSION_TTL_DAYS = 30;

const base: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
};
// The refresh cookie is only sent to the auth routes, never with ordinary requests.
const refreshOptions: CookieOptions = { ...base, path: "/api/auth" };

export const setAuthCookies = (res: Response, { accessToken, refreshToken }: SessionTokens) => {
  res.cookie(ACCESS_COOKIE, accessToken, { ...base, path: "/", maxAge: ACCESS_TTL_SECONDS * 1000 });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...refreshOptions,
    maxAge: SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
};

export const clearAuthCookies = (res: Response) => {
  res.clearCookie(ACCESS_COOKIE, { ...base, path: "/" });
  res.clearCookie(REFRESH_COOKIE, refreshOptions);
};
