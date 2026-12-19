import { Router } from "express";
import { authenticate } from "@/middlewares/authenticate.js";
import { authRoutes } from "@/modules/auth/auth.route.js";
import { categoryRoutes } from "@/modules/categories/categories.route.js";
import { adminUserRoutes } from "@/modules/users/admin.route.js";
import { sendResponse } from "@/utils/response.js";

export const routes = Router();

routes.get("/health", (_req, res) => sendResponse(res, true, null, "Server is healthy"));

// Public and learner modules
routes.use("/auth", authRoutes);
routes.use("/categories", categoryRoutes);

// Admin modules: adminRoutes.use("/<name>", admin<Name>Routes);
// Sign-in is enforced here; each admin router adds its own authorize(permission).
const adminRoutes = Router();
adminRoutes.use(authenticate);
adminRoutes.use("/users", adminUserRoutes);

routes.use("/admin", adminRoutes);
