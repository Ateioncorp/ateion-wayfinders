import { Router } from "express";
import { authenticate } from "@/middlewares/authenticate.js";
import { accountRoutes } from "@/modules/account/account.route.js";
import { authRoutes } from "@/modules/auth/auth.route.js";
import { adminCategoryRoutes } from "@/modules/categories/admin.route.js";
import { categoryRoutes } from "@/modules/categories/categories.route.js";
import { libraryRoutes } from "@/modules/library/library.route.js";
import { adminReportRoutes } from "@/modules/reports/admin.route.js";
import { reportRoutes } from "@/modules/reports/reports.route.js";
import { adminResourceRoutes } from "@/modules/resources/admin.route.js";
import { resourceRoutes } from "@/modules/resources/resources.route.js";
import { adminUserRoutes } from "@/modules/users/admin.route.js";
import { waitlistRoutes } from "@/modules/waitlist/waitlist.route.js";
import { sendResponse } from "@/utils/response.js";

export const routes = Router();

routes.get("/health", (_req, res) => sendResponse(res, true, null, "Server is healthy"));

// Public and learner modules
routes.use("/auth", authRoutes);
routes.use("/account", accountRoutes);
routes.use("/categories", categoryRoutes);
routes.use("/resources", resourceRoutes);
routes.use("/library", libraryRoutes);
routes.use("/waitlist", waitlistRoutes);
routes.use("/reports", reportRoutes);

// Admin modules: adminRoutes.use("/<name>", admin<Name>Routes);
// Sign-in is enforced here; each admin router adds its own authorize(permission).
const adminRoutes = Router();
adminRoutes.use(authenticate);
adminRoutes.use("/users", adminUserRoutes);
adminRoutes.use("/categories", adminCategoryRoutes);
adminRoutes.use("/resources", adminResourceRoutes);
adminRoutes.use("/reports", adminReportRoutes);

routes.use("/admin", adminRoutes);
