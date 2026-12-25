import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { entitlementService } from "./entitlements.service.js";
import type {
  AdminEntitlementListQuery,
  EntitlementIdParams,
  GrantEntitlementBody,
} from "./entitlements.validators.js";

export const getMyEntitlements: RequestHandler = async (req, res) => {
  sendResponse(res, true, await entitlementService.me(currentUser(req).id), "Your access");
};

export const listEntitlements: RequestHandler = async (req, res) => {
  const query = req.query as unknown as AdminEntitlementListQuery; // parsed by validate
  sendResponse(res, true, await entitlementService.list(query), "Entitlements");
};

export const grantEntitlement: RequestHandler<object, unknown, GrantEntitlementBody> = async (
  req,
  res,
) => {
  const entitlement = await entitlementService.grant(req.body, currentUser(req).id);
  sendResponse(res, true, entitlement, "Access granted", STATUS_CODES.CREATED);
};

export const revokeEntitlement: RequestHandler<EntitlementIdParams> = async (req, res) => {
  const entitlement = await entitlementService.revoke(req.params.id, currentUser(req).id);
  sendResponse(res, true, entitlement, "Access revoked");
};
