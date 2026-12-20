import type { RequestHandler } from "express";
import { hasPermission, type Permission } from "@/config/permissions.js";
import { ApiError } from "@/utils/ApiError.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { currentUser } from "./authenticate.js";

/**
 * Use after authenticate. With several permissions, one is enough. Every permission belongs to staff, so it also requires two-step
 * verification to be switched on.
 */
export const authorize =
  (...anyOf: [Permission, ...Permission[]]): RequestHandler =>
  (req, _res, next) => {
    const user = currentUser(req);
    if (!anyOf.some((permission) => hasPermission(user.roles, permission))) {
      throw new ApiError("You do not have permission to do this", STATUS_CODES.FORBIDDEN);
    }
    if (!user.mfaEnabled) {
      throw new ApiError(
        "Turn on two-step verification to use admin tools",
        STATUS_CODES.FORBIDDEN,
      );
    }
    next();
  };
