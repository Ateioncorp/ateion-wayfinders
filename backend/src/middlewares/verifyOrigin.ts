import type { RequestHandler } from "express";
import { env } from "@/config/env.js";
import { ApiError } from "@/utils/ApiError.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF protection alongside SameSite cookies. Browsers always send Origin on cross-site writes;
 * a request without one is not from a browser page (for example a payment webhook).
 */
export const verifyOrigin: RequestHandler = (req, _res, next) => {
  const { origin } = req.headers;
  if (!SAFE_METHODS.has(req.method) && origin && origin !== env.CLIENT_URL) {
    throw new ApiError("Request origin is not allowed", STATUS_CODES.FORBIDDEN);
  }
  next();
};
