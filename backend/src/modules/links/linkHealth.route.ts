import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import { listLinkHealth } from "./linkHealth.controller.js";
import { linkHealthQuery } from "./linkHealth.validators.js";

/** Mounted under /api/admin/link-health. Read-only view of the checker's latest results. */
export const adminLinkHealthRoutes = Router();
adminLinkHealthRoutes.use(authorize("resource:edit", "resource:review", "resource:publish"));

adminLinkHealthRoutes.get("/", validate({ query: linkHealthQuery }), listLinkHealth);
