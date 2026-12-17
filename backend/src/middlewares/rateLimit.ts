import { createHmac } from "node:crypto";
import type { Request, RequestHandler } from "express";
import { env } from "@/config/env.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";

interface RateLimitOptions {
  /** Name of the protected action, for example "login" or "code_redeem". */
  bucket: string;
  windowMs: number;
  max: number;
  /** What to count by. Defaults to the caller's IP address. */
  key?: (req: Request) => string;
}

/** Counts in Postgres, so limits survive restarts and are shared between servers. */
export const rateLimit =
  ({
    bucket,
    windowMs,
    max,
    key = (req) => req.ip ?? "unknown",
  }: RateLimitOptions): RequestHandler =>
  async (req, res, next) => {
    const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);
    const keyHash = createHmac("sha256", env.JWT_ACCESS_SECRET).update(key(req)).digest("hex");

    const { hitCount } = await prisma.rateLimitHit.upsert({
      where: { bucket_keyHash_windowStart: { bucket, keyHash, windowStart } },
      create: { bucket, keyHash, windowStart },
      update: { hitCount: { increment: 1 } },
      select: { hitCount: true },
    });

    if (hitCount > max) {
      const secondsLeft = Math.ceil((windowStart.getTime() + windowMs - Date.now()) / 1000);
      res.setHeader("Retry-After", String(Math.max(secondsLeft, 1)));
      throw new ApiError(
        "Too many attempts. Please try again later.",
        STATUS_CODES.TOO_MANY_REQUESTS,
      );
    }
    next();
  };
