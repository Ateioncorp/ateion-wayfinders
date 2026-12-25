import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { waitlistAdminService } from "./waitlist.admin.service.js";
import type {
  AdminWaitlistListQuery,
  WaitlistEntryIdParams,
} from "./waitlist.admin.validators.js";

export const listWaitlistEntries: RequestHandler = async (req, res) => {
  const query = req.query as unknown as AdminWaitlistListQuery; // parsed by validate
  sendResponse(res, true, await waitlistAdminService.list(query), "Waitlist");
};

export const inviteWaitlistEntry: RequestHandler<WaitlistEntryIdParams> = async (req, res) => {
  const entry = await waitlistAdminService.invite(req.params.id, currentUser(req).id);
  sendResponse(res, true, entry, "Invitation sent");
};

export const deleteWaitlistEntry: RequestHandler<WaitlistEntryIdParams> = async (req, res) => {
  await waitlistAdminService.remove(req.params.id, currentUser(req).id);
  sendResponse(res, true, null, "Waitlist entry deleted");
};
