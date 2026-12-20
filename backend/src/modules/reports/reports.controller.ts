import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { reportService } from "./reports.service.js";
import type {
  CreateReportBody,
  ListReportsQuery,
  ReportIdParams,
  UpdateReportBody,
} from "./reports.validators.js";

export const createReport: RequestHandler<object, unknown, CreateReportBody> = async (req, res) => {
  await reportService.create(req.body);
  sendResponse(res, true, null, "Thank you. We will look at it.", STATUS_CODES.CREATED);
};

export const listReports: RequestHandler = async (req, res) => {
  const query = req.query as unknown as ListReportsQuery; // parsed by validate
  sendResponse(res, true, await reportService.list(query), "Reports");
};

export const updateReport: RequestHandler<ReportIdParams, unknown, UpdateReportBody> = async (
  req,
  res,
) => {
  const report = await reportService.update(req.params.id, req.body, currentUser(req).id);
  sendResponse(res, true, report, "Report saved");
};
