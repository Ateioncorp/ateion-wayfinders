import type { RequestHandler } from "express";
import { sendResponse } from "@/utils/response.js";
import { linkHealthService } from "./linkHealth.service.js";
import type { LinkHealthQuery } from "./linkHealth.validators.js";

export const listLinkHealth: RequestHandler = async (req, res) => {
  const query = req.query as unknown as LinkHealthQuery; // parsed by validate
  sendResponse(res, true, await linkHealthService.list(query), "Link health");
};
