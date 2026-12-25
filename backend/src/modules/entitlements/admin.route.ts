import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import {
  grantEntitlement,
  listEntitlements,
  revokeEntitlement,
} from "./entitlements.controller.js";
import {
  adminEntitlementListQuery,
  entitlementIdParams,
  grantEntitlementBody,
} from "./entitlements.validators.js";

/** Mounted under /api/admin/entitlements. Only super admins have plan:manage. */
export const adminEntitlementRoutes = Router();
adminEntitlementRoutes.use(authorize("plan:manage"));

adminEntitlementRoutes.get(
  "/",
  validate({ query: adminEntitlementListQuery }),
  listEntitlements,
);
adminEntitlementRoutes.post(
  "/",
  validate({ body: grantEntitlementBody }),
  grantEntitlement,
);
adminEntitlementRoutes.post(
  "/:id/revoke",
  validate({ params: entitlementIdParams }),
  revokeEntitlement,
);
