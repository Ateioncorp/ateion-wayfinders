import { Router } from "express";
import { rateLimit } from "@/middlewares/rateLimit.js";
import { validate } from "@/middlewares/validate.js";
import { createReport } from "./reports.controller.js";
import { createReportBody } from "./reports.validators.js";

export const reportRoutes = Router();

reportRoutes.post(
  "/",
  validate({ body: createReportBody }),
  rateLimit({ bucket: "report", windowMs: 60 * 60 * 1000, max: 10 }),
  createReport,
);
