import { Router } from "express";
import { authenticate } from "@/middlewares/authenticate.js";
import { getMyEntitlements } from "./entitlements.controller.js";

/** The signed-in person's own active access. Never lists anyone else. */
export const entitlementRoutes = Router();
entitlementRoutes.get("/me", authenticate, getMyEntitlements);
