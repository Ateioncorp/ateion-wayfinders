import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { userAdminService } from "./users.service.js";
import type {
  AdminUserListQuery,
  GrantRoleBody,
  UserIdParams,
  UserRoleParams,
} from "./users.validators.js";

export const listUsers: RequestHandler = async (req, res) => {
  const query = req.query as unknown as AdminUserListQuery; // parsed by validate
  sendResponse(res, true, await userAdminService.list(query), "Users");
};

export const grantUserRole: RequestHandler<UserIdParams, unknown, GrantRoleBody> = async (
  req,
  res,
) => {
  await userAdminService.grantRole(req.params.id, req.body.role, currentUser(req).id);
  sendResponse(res, true, null, "Role given");
};

export const revokeUserRole: RequestHandler<UserRoleParams> = async (req, res) => {
  await userAdminService.revokeRole(req.params.id, req.params.role, currentUser(req).id);
  sendResponse(res, true, null, "Role removed");
};

export const suspendUser: RequestHandler<UserIdParams> = async (req, res) => {
  await userAdminService.suspend(req.params.id, currentUser(req).id);
  sendResponse(res, true, null, "Account suspended and signed out");
};

export const reactivateUser: RequestHandler<UserIdParams> = async (req, res) => {
  await userAdminService.reactivate(req.params.id, currentUser(req).id);
  sendResponse(res, true, null, "Account reactivated");
};

export const resetUserMfa: RequestHandler<UserIdParams> = async (req, res) => {
  await userAdminService.resetMfa(req.params.id, currentUser(req).id);
  sendResponse(res, true, null, "Two-step verification was reset and the user was signed out");
};
