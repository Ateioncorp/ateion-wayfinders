import { Router, type Request } from "express";
import { authenticate } from "@/middlewares/authenticate.js";
import { rateLimit } from "@/middlewares/rateLimit.js";
import { validate } from "@/middlewares/validate.js";
import * as auth from "./auth.controller.js";
import {
  emailBody,
  googleLoginBody,
  loginBody,
  mfaCodeBody,
  mfaDisableBody,
  mfaLoginBody,
  registerBody,
  resetPasswordBody,
  tokenBody,
} from "./auth.validators.js";

const MINUTE = 60_000;
// Runs after validate, so the email is already trimmed and checked.
const byEmail = (req: Request) => `email:${String(req.body.email).toLowerCase()}`;

export const authRoutes = Router();

authRoutes.post(
  "/register",
  validate({ body: registerBody }),
  rateLimit({ bucket: "register", windowMs: 60 * MINUTE, max: 10 }),
  auth.register,
);
authRoutes.post(
  "/verify-email",
  validate({ body: tokenBody }),
  rateLimit({ bucket: "link_token", windowMs: 15 * MINUTE, max: 30 }),
  auth.verifyEmail,
);
authRoutes.post(
  "/resend-verification",
  validate({ body: emailBody }),
  rateLimit({ bucket: "email_send", windowMs: 60 * MINUTE, max: 5, key: byEmail }),
  auth.resendVerification,
);
authRoutes.post(
  "/login",
  validate({ body: loginBody }),
  rateLimit({ bucket: "login_ip", windowMs: 15 * MINUTE, max: 30 }),
  rateLimit({ bucket: "login_email", windowMs: 15 * MINUTE, max: 10, key: byEmail }),
  auth.login,
);
authRoutes.post(
  "/google",
  validate({ body: googleLoginBody }),
  rateLimit({ bucket: "login_ip", windowMs: 15 * MINUTE, max: 30 }),
  auth.loginWithGoogle,
);
authRoutes.post(
  "/login/mfa",
  validate({ body: mfaLoginBody }),
  rateLimit({ bucket: "mfa", windowMs: 15 * MINUTE, max: 10 }),
  // Also per sign-in attempt, so spreading guesses over many addresses does not help.
  rateLimit({
    bucket: "mfa_challenge",
    windowMs: 15 * MINUTE,
    max: 5,
    key: (req) => String(req.body.challengeToken),
  }),
  auth.loginWithMfa,
);
authRoutes.post("/refresh", auth.refresh);
authRoutes.post("/logout", authenticate, auth.logout);
authRoutes.post(
  "/forgot-password",
  validate({ body: emailBody }),
  rateLimit({ bucket: "email_send", windowMs: 60 * MINUTE, max: 5, key: byEmail }),
  auth.forgotPassword,
);
authRoutes.post(
  "/reset-password",
  validate({ body: resetPasswordBody }),
  rateLimit({ bucket: "link_token", windowMs: 15 * MINUTE, max: 30 }),
  auth.resetPassword,
);
authRoutes.get("/me", authenticate, auth.me);
authRoutes.post("/mfa/setup", authenticate, auth.startMfaSetup);
authRoutes.post(
  "/mfa/enable",
  authenticate,
  validate({ body: mfaCodeBody }),
  rateLimit({ bucket: "mfa", windowMs: 15 * MINUTE, max: 10 }),
  auth.enableMfa,
);
authRoutes.post(
  "/mfa/recovery-codes",
  authenticate,
  validate({ body: mfaCodeBody }),
  rateLimit({ bucket: "mfa", windowMs: 15 * MINUTE, max: 10 }),
  auth.regenerateRecoveryCodes,
);
authRoutes.post(
  "/mfa/disable",
  authenticate,
  validate({ body: mfaDisableBody }),
  rateLimit({ bucket: "mfa", windowMs: 15 * MINUTE, max: 10 }),
  auth.disableMfa,
);
