import { Router } from "express";
import { authenticate } from "@/middlewares/authenticate.js";
import { rateLimit } from "@/middlewares/rateLimit.js";
import { validate } from "@/middlewares/validate.js";
import * as waitlist from "./waitlist.controller.js";
import { joinAsUserBody, joinWaitlistBody, leaveWaitlistBody } from "./waitlist.validators.js";

const HOUR = 60 * 60 * 1000;

/** Joining never charges anything. Payments arrive in Phase 4. */
export const waitlistRoutes = Router();

waitlistRoutes.get("/plans", waitlist.listPlans);
waitlistRoutes.post(
  "/",
  validate({ body: joinWaitlistBody }),
  rateLimit({ bucket: "waitlist", windowMs: HOUR, max: 10 }),
  waitlist.joinWaitlist,
);
waitlistRoutes.post(
  "/leave",
  validate({ body: leaveWaitlistBody }),
  rateLimit({ bucket: "waitlist_leave", windowMs: HOUR, max: 30 }),
  waitlist.leaveWithToken,
);
waitlistRoutes.get("/me", authenticate, waitlist.getMyWaitlist);
waitlistRoutes.post(
  "/me",
  authenticate,
  validate({ body: joinAsUserBody }),
  rateLimit({ bucket: "waitlist", windowMs: HOUR, max: 10 }),
  waitlist.joinAsUser,
);
waitlistRoutes.delete("/me", authenticate, waitlist.leaveAsUser);
