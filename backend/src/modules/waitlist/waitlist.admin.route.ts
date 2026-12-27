import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import {
  deleteWaitlistEntry,
  inviteWaitlistEntry,
  listWaitlistEntries,
} from "./waitlist.admin.controller.js";
import {
  adminWaitlistListQuery,
  waitlistEntryIdParams,
} from "./waitlist.admin.validators.js";

/** Mounted under /api/admin/waitlist. */
export const adminWaitlistRoutes = Router();
adminWaitlistRoutes.use(authorize("waitlist:manage"));

adminWaitlistRoutes.get(
  "/",
  validate({ query: adminWaitlistListQuery }),
  listWaitlistEntries,
);
adminWaitlistRoutes.post(
  "/:id/invite",
  validate({ params: waitlistEntryIdParams }),
  inviteWaitlistEntry,
);
adminWaitlistRoutes.delete(
  "/:id",
  validate({ params: waitlistEntryIdParams }),
  deleteWaitlistEntry,
);
