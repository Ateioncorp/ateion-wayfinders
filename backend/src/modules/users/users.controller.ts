import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { userAdminService } from "./users.service.js";
import type { UserIdParams } from "./users.validators.js";

export const resetUserMfa: RequestHandler<UserIdParams> = async (req, res) => {
  await userAdminService.resetMfa(req.params.id, currentUser(req).id);
  sendResponse(res, true, null, "Two-step verification was reset and the user was signed out");
};
