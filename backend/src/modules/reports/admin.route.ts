import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import { listReports, updateReport } from "./reports.controller.js";
import { listReportsQuery, reportIdParams, updateReportBody } from "./reports.validators.js";

/** Mounted under /api/admin/reports, where authenticate has already run. */
export const adminReportRoutes = Router();

adminReportRoutes.use(authorize("report:manage"));

adminReportRoutes.get("/", validate({ query: listReportsQuery }), listReports);
adminReportRoutes.patch(
  "/:id",
  validate({ params: reportIdParams, body: updateReportBody }),
  updateReport,
);
