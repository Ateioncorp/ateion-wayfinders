import type { RequestHandler } from "express";
import { ApiError } from "@/utils/ApiError.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";

export const notFoundHandler: RequestHandler = () => {
  throw new ApiError("Route not found", STATUS_CODES.NOT_FOUND);
};
