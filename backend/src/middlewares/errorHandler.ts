import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { Prisma } from "@/generated/prisma/client.js";
import { ApiError } from "@/utils/ApiError.js";
import { logger } from "@/utils/logger.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";

const PRISMA_ERRORS: Record<string, [string, number]> = {
  P2002: ["This already exists", STATUS_CODES.CONFLICT],
  P2003: ["This is still in use or refers to something that does not exist", STATUS_CODES.CONFLICT],
  P2025: ["Not found", STATUS_CODES.NOT_FOUND],
};

/** Errors raised by express.json(), such as malformed JSON or a body that is too large. */
const isBodyError = (err: unknown): err is Error & { status: number } =>
  err instanceof Error && "type" in err && "status" in err && Number(err.status) < 500;

export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof ApiError) {
    return sendResponse(res, false, null, err.message, err.statusCode);
  }
  if (err instanceof ZodError) {
    const errors = err.issues.map(({ path, message }) => ({ field: path.join("."), message }));
    return sendResponse(
      res,
      false,
      { errors },
      "Please check your input",
      STATUS_CODES.BAD_REQUEST,
    );
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const known = PRISMA_ERRORS[err.code];
    if (known) return sendResponse(res, false, null, ...known);
  }
  if (isBodyError(err)) {
    return sendResponse(res, false, null, "The request body could not be read", err.status);
  }

  logger.error("Unhandled error", err, { method: req.method, path: req.path });
  sendResponse(
    res,
    false,
    null,
    "Something went wrong. Please try again.",
    STATUS_CODES.SERVER_ERROR,
  );
};
