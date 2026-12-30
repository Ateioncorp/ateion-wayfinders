import { Router } from "express";
import { authenticate } from "@/middlewares/authenticate.js";
import { accountRoutes } from "@/modules/account/account.route.js";
import { adminAnalyticsRoutes } from "@/modules/analytics/analytics.route.js";
import { authRoutes } from "@/modules/auth/auth.route.js";
import { betaRoutes } from "@/modules/beta/beta.route.js";
import { adminBetaRoutes } from "@/modules/beta/beta.admin.route.js";
import { commentRoutes } from "@/modules/comments/comments.route.js";
import { adminCategoryRoutes } from "@/modules/categories/admin.route.js";
import { categoryRoutes } from "@/modules/categories/categories.route.js";
import { adminCollectionRoutes } from "@/modules/collections/admin.route.js";
import { collectionRoutes } from "@/modules/collections/collections.route.js";
import { adminEntitlementRoutes } from "@/modules/entitlements/admin.route.js";
import { entitlementRoutes } from "@/modules/entitlements/entitlements.route.js";
import { libraryRoutes } from "@/modules/library/library.route.js";
import { adminLinkHealthRoutes } from "@/modules/links/linkHealth.route.js";
import { adminPathwayRoutes } from "@/modules/pathways/admin.route.js";
import { pathwayRoutes } from "@/modules/pathways/pathways.route.js";
import { adminPlanRoutes } from "@/modules/plans/plans.route.js";
import { adminQualityLabelRoutes } from "@/modules/quality/admin.route.js";
import { adminReportRoutes } from "@/modules/reports/admin.route.js";
import { reportRoutes } from "@/modules/reports/reports.route.js";
import { adminResourceRoutes } from "@/modules/resources/admin.route.js";
import { resourceRoutes } from "@/modules/resources/resources.route.js";
import { adminUserRoutes } from "@/modules/users/admin.route.js";
import { adminWaitlistRoutes } from "@/modules/waitlist/waitlist.admin.route.js";
import { waitlistRoutes } from "@/modules/waitlist/waitlist.route.js";
import { sendResponse } from "@/utils/response.js";

export const routes = Router();

routes.get("/health", (_req, res) => sendResponse(res, true, null, "Server is healthy"));

// Public and learner modules
routes.use("/auth", authRoutes);
routes.use("/account", accountRoutes);
routes.use("/categories", categoryRoutes);
routes.use("/collections", collectionRoutes);
routes.use("/resources", resourceRoutes);
routes.use("/comments", commentRoutes);
routes.use("/pathways", pathwayRoutes);
routes.use("/library", libraryRoutes);
routes.use("/entitlements", entitlementRoutes);
routes.use("/waitlist", waitlistRoutes);
routes.use("/beta", betaRoutes);
routes.use("/reports", reportRoutes);

// Admin modules: authenticate is enforced here; each admin router adds its own authorize(permission).
const adminRoutes = Router();
adminRoutes.use(authenticate);
adminRoutes.use("/users", adminUserRoutes);
adminRoutes.use("/categories", adminCategoryRoutes);
adminRoutes.use("/resources", adminResourceRoutes);
adminRoutes.use("/quality-labels", adminQualityLabelRoutes);
adminRoutes.use("/collections", adminCollectionRoutes);
adminRoutes.use("/pathways", adminPathwayRoutes);
adminRoutes.use("/plans", adminPlanRoutes);
adminRoutes.use("/entitlements", adminEntitlementRoutes);
adminRoutes.use("/waitlist", adminWaitlistRoutes);
adminRoutes.use("/beta", adminBetaRoutes);
adminRoutes.use("/analytics", adminAnalyticsRoutes);
adminRoutes.use("/link-health", adminLinkHealthRoutes);
adminRoutes.use("/reports", adminReportRoutes);

routes.use("/admin", adminRoutes);
