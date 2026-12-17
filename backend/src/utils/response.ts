import type { Response } from "express";
import { STATUS_CODES } from "./statusCodes.js";

/** Every endpoint answers with { status, data, message }. */
export const sendResponse = (
  res: Response,
  status: boolean,
  data: unknown,
  message = "",
  statusCode: number = STATUS_CODES.OK,
) => {
  res.status(statusCode).json({ status, data, message });
};
