import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import {
  createQualityLabel,
  deleteQualityLabel,
  listQualityLabels,
  updateQualityLabel,
} from "./quality.controller.js";
import {
  createQualityLabelBody,
  qualityLabelIdParams,
  updateQualityLabelBody,
} from "./quality.validators.js";

/** Mounted under /api/admin/quality-labels. */
export const adminQualityLabelRoutes = Router();
adminQualityLabelRoutes.use(authorize("quality:manage"));

adminQualityLabelRoutes.get("/", listQualityLabels);
adminQualityLabelRoutes.post("/", validate({ body: createQualityLabelBody }), createQualityLabel);
adminQualityLabelRoutes.patch(
  "/:id",
  validate({ params: qualityLabelIdParams, body: updateQualityLabelBody }),
  updateQualityLabel,
);
adminQualityLabelRoutes.delete(
  "/:id",
  validate({ params: qualityLabelIdParams }),
  deleteQualityLabel,
);
