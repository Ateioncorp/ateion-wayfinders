import type { RequestHandler } from "express";
import { sendResponse } from "@/utils/response.js";
import { analyticsService } from "./analytics.service.js";
import type { AnalyticsQuery, ZeroResultQuery } from "./analytics.validators.js";

export const getAnalyticsOverview: RequestHandler = async (req, res) => {
  const query = req.query as unknown as AnalyticsQuery; // parsed by validate
  sendResponse(res, true, await analyticsService.overview(query), "Analytics");
};

export const listZeroResultSearches: RequestHandler = async (req, res) => {
  const query = req.query as unknown as ZeroResultQuery; // parsed by validate
  sendResponse(res, true, await analyticsService.zeroResults(query), "Zero-result searches");
};
