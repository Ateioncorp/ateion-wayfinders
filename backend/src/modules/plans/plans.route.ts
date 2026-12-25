import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import { createPlan, listPlansAdmin, updatePlan } from "./plans.controller.js";
import { createPlanBody, planIdParams, updatePlanBody } from "./plans.validators.js";

/** Mounted under /api/admin/plans. Only super admins have plan:manage. */
export const adminPlanRoutes = Router();
adminPlanRoutes.use(authorize("plan:manage"));

adminPlanRoutes.get("/", listPlansAdmin);
adminPlanRoutes.post("/", validate({ body: createPlanBody }), createPlan);
adminPlanRoutes.patch(
  "/:id",
  validate({ params: planIdParams, body: updatePlanBody }),
  updatePlan,
);
