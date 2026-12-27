import { Router } from "express";
import { authenticate } from "@/middlewares/authenticate.js";
import { validate } from "@/middlewares/validate.js";
import {
  getFilterOptions,
  getRandomResource,
  getResource,
  getResourceAccess,
  listHandpicked,
  listResources,
} from "./resources.controller.js";
import { listResourcesQuery, resourceSlugParams } from "./resources.validators.js";

export const resourceRoutes = Router();

resourceRoutes.get("/", validate({ query: listResourcesQuery }), listResources);
resourceRoutes.get("/filters", getFilterOptions);
resourceRoutes.get("/handpicked", listHandpicked);
resourceRoutes.get("/random", getRandomResource);
resourceRoutes.get("/by-slug/:slug", validate({ params: resourceSlugParams }), getResource);
resourceRoutes.get(
  "/by-slug/:slug/access",
  authenticate,
  validate({ params: resourceSlugParams }),
  getResourceAccess,
);
