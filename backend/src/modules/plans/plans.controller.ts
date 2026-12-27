import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { plansService } from "./plans.service.js";
import type { CreatePlanBody, PlanIdParams, UpdatePlanBody } from "./plans.validators.js";

export const listPlansAdmin: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await plansService.list(), "Plans");
};

export const createPlan: RequestHandler<object, unknown, CreatePlanBody> = async (req, res) => {
  const plan = await plansService.create(req.body, currentUser(req).id);
  sendResponse(res, true, plan, "Plan created", STATUS_CODES.CREATED);
};

export const updatePlan: RequestHandler<PlanIdParams, unknown, UpdatePlanBody> = async (
  req,
  res,
) => {
  const plan = await plansService.update(req.params.id, req.body, currentUser(req).id);
  sendResponse(res, true, plan, "Plan saved");
};
