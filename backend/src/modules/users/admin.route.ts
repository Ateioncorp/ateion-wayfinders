import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import {
  grantUserRole,
  listUsers,
  reactivateUser,
  resetUserMfa,
  revokeUserRole,
  suspendUser,
} from "./users.controller.js";
import {
  adminUserListQuery,
  grantRoleBody,
  userIdParams,
  userRoleParams,
} from "./users.validators.js";

/** Mounted under /api/admin/users, where authenticate has already run. */
export const adminUserRoutes = Router();

adminUserRoutes.use(authorize("user:manage"));

adminUserRoutes.get("/", validate({ query: adminUserListQuery }), listUsers);
adminUserRoutes.post(
  "/:id/roles",
  validate({ params: userIdParams, body: grantRoleBody }),
  grantUserRole,
);
adminUserRoutes.delete("/:id/roles/:role", validate({ params: userRoleParams }), revokeUserRole);
adminUserRoutes.post("/:id/suspend", validate({ params: userIdParams }), suspendUser);
adminUserRoutes.post("/:id/reactivate", validate({ params: userIdParams }), reactivateUser);
adminUserRoutes.post("/:id/mfa/reset", validate({ params: userIdParams }), resetUserMfa);
