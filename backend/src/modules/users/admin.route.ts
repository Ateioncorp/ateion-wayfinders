import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import { resetUserMfa } from "./users.controller.js";
import { userIdParams } from "./users.validators.js";

/** Mounted under /api/admin/users, where authenticate has already run. */
export const adminUserRoutes = Router();

adminUserRoutes.use(authorize("user:manage"));

adminUserRoutes.post("/:id/mfa/reset", validate({ params: userIdParams }), resetUserMfa);
