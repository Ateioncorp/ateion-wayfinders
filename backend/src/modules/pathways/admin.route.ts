import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import {
  createPathway,
  deletePathway,
  getAdminPathway,
  listAdminPathways,
  setPathwayStages,
  setPathwayStatus,
  updatePathway,
} from "./pathways.controller.js";
import {
  createPathwayBody,
  pathwayIdParams,
  pathwayStagesBody,
  pathwayStatusBody,
  updatePathwayBody,
} from "./pathways.validators.js";

/** Mounted under /api/admin/pathways. */
export const adminPathwayRoutes = Router();
adminPathwayRoutes.use(authorize("pathway:manage"));

adminPathwayRoutes.get("/", listAdminPathways);
adminPathwayRoutes.post("/", validate({ body: createPathwayBody }), createPathway);
adminPathwayRoutes.get("/:id", validate({ params: pathwayIdParams }), getAdminPathway);
adminPathwayRoutes.patch(
  "/:id",
  validate({ params: pathwayIdParams, body: updatePathwayBody }),
  updatePathway,
);
adminPathwayRoutes.delete("/:id", validate({ params: pathwayIdParams }), deletePathway);
adminPathwayRoutes.put(
  "/:id/stages",
  validate({ params: pathwayIdParams, body: pathwayStagesBody }),
  setPathwayStages,
);
adminPathwayRoutes.patch(
  "/:id/status",
  validate({ params: pathwayIdParams, body: pathwayStatusBody }),
  setPathwayStatus,
);
