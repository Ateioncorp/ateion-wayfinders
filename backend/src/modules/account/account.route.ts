import { Router } from "express";
import { authenticate, currentUser } from "@/middlewares/authenticate.js";
import { rateLimit } from "@/middlewares/rateLimit.js";
import { validate } from "@/middlewares/validate.js";
import { deleteAccount, exportAccount, getAccount, updateAccount } from "./account.controller.js";
import { deleteAccountBody, updateAccountBody } from "./account.validators.js";

const HOUR = 60 * 60 * 1000;

/** Everything here belongs to the signed-in person. */
export const accountRoutes = Router();

accountRoutes.use(authenticate);

accountRoutes.get("/", getAccount);
accountRoutes.patch("/", validate({ body: updateAccountBody }), updateAccount);
accountRoutes.get(
  "/export",
  rateLimit({
    bucket: "account_export",
    windowMs: HOUR,
    max: 10,
    key: (req) => currentUser(req).id,
  }),
  exportAccount,
);
// A POST, because the confirmation travels in the body.
accountRoutes.post(
  "/delete",
  validate({ body: deleteAccountBody }),
  rateLimit({
    bucket: "account_delete",
    windowMs: HOUR,
    max: 5,
    key: (req) => currentUser(req).id,
  }),
  deleteAccount,
);
