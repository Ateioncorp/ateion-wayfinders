import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { waitlistService } from "./waitlist.service.js";
import type { JoinAsUserBody, JoinWaitlistBody, LeaveWaitlistBody } from "./waitlist.validators.js";

type Body<T> = RequestHandler<object, unknown, T>;

export const listPlans: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await waitlistService.plans(), "Plans");
};

export const joinWaitlist: Body<JoinWaitlistBody> = async (req, res) => {
  await waitlistService.join(req.body);
  sendResponse(res, true, null, "You are on the waitlist. Nothing was charged.");
};

export const getMyWaitlist: RequestHandler = async (req, res) => {
  sendResponse(res, true, await waitlistService.forUser(currentUser(req).id), "Waitlist");
};

export const joinAsUser: Body<JoinAsUserBody> = async (req, res) => {
  const entry = await waitlistService.joinAsUser(currentUser(req).id, req.body.planCode);
  sendResponse(res, true, entry, "You are on the waitlist. Nothing was charged.");
};

export const leaveAsUser: RequestHandler = async (req, res) => {
  await waitlistService.leaveAsUser(currentUser(req).id);
  sendResponse(res, true, null, "You left the waitlist and your entry is deleted");
};

export const leaveWithToken: Body<LeaveWaitlistBody> = async (req, res) => {
  await waitlistService.leaveWithToken(req.body.token);
  sendResponse(res, true, null, "You left the waitlist and your entry is deleted");
};
