import type { Request, RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { resourceService } from "./resources.service.js";
import type { ListResourcesQuery, ResourceSlugParams } from "./resources.validators.js";

export const listResources: RequestHandler = async (req: Request, res) => {
  const query = req.query as unknown as ListResourcesQuery; // parsed by validate
  sendResponse(res, true, await resourceService.list(query), "Resources");
};

export const getFilterOptions: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await resourceService.filterOptions(), "Filters");
};

export const getRandomResource: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await resourceService.random(), "Random resource");
};

export const listHandpicked: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await resourceService.handpicked(), "Handpicked resources");
};

export const getResource: RequestHandler<ResourceSlugParams> = async (req, res) => {
  sendResponse(res, true, await resourceService.get(req.params.slug), "Resource");
};

export const getResourceAccess: RequestHandler<ResourceSlugParams> = async (req, res) => {
  const access = await resourceService.getAccess(req.params.slug, currentUser(req).id);
  res.set("Cache-Control", "private, no-store");
  sendResponse(res, true, access, "Link");
};
