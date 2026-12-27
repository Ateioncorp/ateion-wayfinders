import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import { getAnalyticsOverview, listZeroResultSearches } from "./analytics.controller.js";
import { analyticsQuery, zeroResultQuery } from "./analytics.validators.js";

/** Mounted under /api/admin/analytics. */
export const adminAnalyticsRoutes = Router();
adminAnalyticsRoutes.use(authorize("analytics:view"));

adminAnalyticsRoutes.get("/", validate({ query: analyticsQuery }), getAnalyticsOverview);
adminAnalyticsRoutes.get(
  "/zero-results",
  validate({ query: zeroResultQuery }),
  listZeroResultSearches,
);
