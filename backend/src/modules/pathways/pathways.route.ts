import { Router } from "express";
import { authenticate } from "@/middlewares/authenticate.js";
import { validate } from "@/middlewares/validate.js";
import {
  getPathwayProgress,
  getPublicPathway,
  listMyPathways,
  listPublicPathways,
  startPathway,
} from "./pathways.controller.js";
import { pathwaySlugParams } from "./pathways.validators.js";

export const pathwayRoutes = Router();
pathwayRoutes.get("/", listPublicPathways);
pathwayRoutes.get("/mine", authenticate, listMyPathways);
pathwayRoutes.get(
  "/:slug/progress",
  authenticate,
  validate({ params: pathwaySlugParams }),
  getPathwayProgress,
);
pathwayRoutes.post(
  "/:slug/start",
  authenticate,
  validate({ params: pathwaySlugParams }),
  startPathway,
);
pathwayRoutes.get("/:slug", validate({ params: pathwaySlugParams }), getPublicPathway);
