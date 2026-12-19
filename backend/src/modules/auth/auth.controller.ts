import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { REFRESH_COOKIE, clearAuthCookies, setAuthCookies } from "./auth.cookies.js";
import { authService } from "./auth.service.js";
import type {
  EmailBody,
  GoogleLoginBody,
  LoginBody,
  MfaCodeBody,
  MfaDisableBody,
  MfaLoginBody,
  RegisterBody,
  ResetPasswordBody,
  TokenBody,
} from "./auth.validators.js";

type Body<T> = RequestHandler<object, unknown, T>;

const CHECK_EMAIL =
  "If that email can be used, we have sent a message to it. Please check your inbox.";

export const register: Body<RegisterBody> = async (req, res) => {
  await authService.register(req.body);
  sendResponse(res, true, null, "Check your email to confirm your account", STATUS_CODES.CREATED);
};

export const verifyEmail: Body<TokenBody> = async (req, res) => {
  await authService.verifyEmail(req.body.token);
  sendResponse(res, true, null, "Your email is confirmed. You can sign in now.");
};

export const resendVerification: Body<EmailBody> = async (req, res) => {
  await authService.resendVerification(req.body.email);
  sendResponse(res, true, null, CHECK_EMAIL);
};

export const login: Body<LoginBody> = async (req, res) => {
  const result = await authService.login(req.body);
  if (result.mfaRequired) {
    return sendResponse(res, true, result, "Enter the code from your authenticator app");
  }
  setAuthCookies(res, result.tokens);
  sendResponse(res, true, { mfaRequired: false, user: result.user }, "Signed in");
};

export const loginWithGoogle: Body<GoogleLoginBody> = async (req, res) => {
  const result = await authService.loginWithGoogle(req.body);
  if ("signUpRequired" in result) {
    return sendResponse(res, true, result, "Confirm you are 18 or older and accept the terms");
  }
  if (result.mfaRequired) {
    return sendResponse(res, true, result, "Enter the code from your authenticator app");
  }
  setAuthCookies(res, result.tokens);
  sendResponse(res, true, { mfaRequired: false, user: result.user }, "Signed in");
};

export const loginWithMfa: Body<MfaLoginBody> = async (req, res) => {
  const { tokens, user } = await authService.loginWithMfa(req.body);
  setAuthCookies(res, tokens);
  sendResponse(res, true, { mfaRequired: false, user }, "Signed in");
};

export const refresh: RequestHandler = async (req, res) => {
  try {
    setAuthCookies(res, await authService.refresh(req.cookies?.[REFRESH_COOKIE]));
  } catch (error) {
    clearAuthCookies(res);
    throw error;
  }
  sendResponse(res, true, null, "Session renewed");
};

export const logout: RequestHandler = async (req, res) => {
  await authService.logout(currentUser(req).sessionId);
  clearAuthCookies(res);
  sendResponse(res, true, null, "Signed out");
};

export const forgotPassword: Body<EmailBody> = async (req, res) => {
  await authService.forgotPassword(req.body.email);
  sendResponse(res, true, null, CHECK_EMAIL);
};

export const resetPassword: Body<ResetPasswordBody> = async (req, res) => {
  await authService.resetPassword(req.body);
  clearAuthCookies(res);
  sendResponse(res, true, null, "Your password is changed. Please sign in.");
};

export const me: RequestHandler = async (req, res) => {
  sendResponse(res, true, await authService.me(currentUser(req).id), "Signed-in user");
};

export const startMfaSetup: RequestHandler = async (req, res) => {
  const setup = await authService.startMfaSetup(currentUser(req).id);
  sendResponse(res, true, setup, "Scan the code with your authenticator app, then enter a code");
};

export const enableMfa: Body<MfaCodeBody> = async (req, res) => {
  const result = await authService.enableMfa(currentUser(req).id, req.body.code);
  sendResponse(res, true, result, "Two-step verification is on. Save your recovery codes now.");
};

export const regenerateRecoveryCodes: Body<MfaCodeBody> = async (req, res) => {
  const result = await authService.regenerateRecoveryCodes(currentUser(req).id, req.body.code);
  sendResponse(res, true, result, "New recovery codes. The old ones no longer work.");
};

export const disableMfa: Body<MfaDisableBody> = async (req, res) => {
  await authService.disableMfa(currentUser(req).id, req.body);
  sendResponse(res, true, null, "Two-step verification is off");
};
