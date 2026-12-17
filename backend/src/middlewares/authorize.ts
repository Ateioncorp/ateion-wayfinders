import type { RequestHandler } from "express";
import { hasPermission, type Permission } from "@/config/permissions.js";
import { ApiError } from "@/utils/ApiError.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { currentUser } from "./authenticate.js";

/** Use after authenticate. */
export const authorize =
  (permission: Permission): RequestHandler =>
  (req, _res, next) => {
    if (!hasPermission(currentUser(req).roles, permission)) {
      throw new ApiError("You do not have permission to do this", STATUS_CODES.FORBIDDEN);
    }
    next();
  };
