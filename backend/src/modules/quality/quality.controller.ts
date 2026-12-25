import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { qualityLabelService } from "./quality.service.js";
import type {
  CreateQualityLabelBody,
  QualityLabelIdParams,
  UpdateQualityLabelBody,
} from "./quality.validators.js";

export const listQualityLabels: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await qualityLabelService.list(), "Quality labels");
};

export const createQualityLabel: RequestHandler<object, unknown, CreateQualityLabelBody> = async (
  req,
  res,
) => {
  const label = await qualityLabelService.create(req.body, currentUser(req).id);
  sendResponse(res, true, label, "Quality label created", STATUS_CODES.CREATED);
};

export const updateQualityLabel: RequestHandler<
  QualityLabelIdParams,
  unknown,
  UpdateQualityLabelBody
> = async (req, res) => {
  const label = await qualityLabelService.update(req.params.id, req.body, currentUser(req).id);
  sendResponse(res, true, label, "Quality label saved");
};

export const deleteQualityLabel: RequestHandler<QualityLabelIdParams> = async (req, res) => {
  await qualityLabelService.remove(req.params.id, currentUser(req).id);
  sendResponse(res, true, null, "Quality label deleted");
};
