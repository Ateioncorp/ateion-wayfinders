import { Router } from "express";
import { authenticate } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";

export const routes = Router();

routes.get("/health", (_req, res) => sendResponse(res, true, null, "Server is healthy"));

// Public and learner modules: routes.use("/<name>", <name>Routes);

// Admin modules: adminRoutes.use("/<name>", admin<Name>Routes);
// Sign-in is enforced here; each admin router adds its own authorize(permission).
const adminRoutes = Router();
adminRoutes.use(authenticate);

routes.use("/admin", adminRoutes);
