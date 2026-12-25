import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { pathwaysService } from "./pathways.service.js";
import type {
  CreatePathwayBody,
  PathwayIdParams,
  PathwaySlugParams,
  PathwayStagesBody,
  PathwayStatusBody,
  UpdatePathwayBody,
} from "./pathways.validators.js";

export const listPublicPathways: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await pathwaysService.publicList(), "Pathways");
};

export const getPublicPathway: RequestHandler<PathwaySlugParams> = async (req, res) => {
  sendResponse(res, true, await pathwaysService.publicGet(req.params.slug), "Pathway");
};

export const startPathway: RequestHandler<PathwaySlugParams> = async (req, res) => {
  const progress = await pathwaysService.start(currentUser(req).id, req.params.slug);
  sendResponse(res, true, progress, "Pathway started");
};

export const getPathwayProgress: RequestHandler<PathwaySlugParams> = async (req, res) => {
  const progress = await pathwaysService.progressForUser(currentUser(req).id, req.params.slug);
  sendResponse(res, true, progress, "Progress");
};

export const listMyPathways: RequestHandler = async (req, res) => {
  sendResponse(res, true, await pathwaysService.mine(currentUser(req).id), "Your pathways");
};

export const listAdminPathways: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await pathwaysService.adminList(), "Pathways");
};

export const getAdminPathway: RequestHandler<PathwayIdParams> = async (req, res) => {
  sendResponse(res, true, await pathwaysService.adminGet(req.params.id), "Pathway");
};

export const createPathway: RequestHandler<object, unknown, CreatePathwayBody> = async (
  req,
  res,
) => {
  const pathway = await pathwaysService.create(req.body, currentUser(req).id);
  sendResponse(res, true, pathway, "Pathway created", STATUS_CODES.CREATED);
};

export const updatePathway: RequestHandler<PathwayIdParams, unknown, UpdatePathwayBody> = async (
  req,
  res,
) => {
  const pathway = await pathwaysService.update(req.params.id, req.body, currentUser(req).id);
  sendResponse(res, true, pathway, "Pathway saved");
};

export const deletePathway: RequestHandler<PathwayIdParams> = async (req, res) => {
  await pathwaysService.remove(req.params.id, currentUser(req).id);
  sendResponse(res, true, null, "Pathway deleted");
};

export const setPathwayStages: RequestHandler<PathwayIdParams, unknown, PathwayStagesBody> = async (
  req,
  res,
) => {
  const pathway = await pathwaysService.setStages(req.params.id, req.body, currentUser(req).id);
  sendResponse(res, true, pathway, "Stages saved");
};

export const setPathwayStatus: RequestHandler<PathwayIdParams, unknown, PathwayStatusBody> = async (
  req,
  res,
) => {
  const pathway = await pathwaysService.setStatus(
    req.params.id,
    req.body.workflowStatus,
    currentUser(req).id,
  );
  sendResponse(res, true, pathway, "Pathway status saved");
};
