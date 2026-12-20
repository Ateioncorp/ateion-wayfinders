import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { clearAuthCookies } from "@/modules/auth/auth.cookies.js";
import { sendResponse } from "@/utils/response.js";
import { accountService } from "./account.service.js";
import type { DeleteAccountBody, UpdateAccountBody } from "./account.validators.js";

type Body<T> = RequestHandler<object, unknown, T>;

export const getAccount: RequestHandler = async (req, res) => {
  sendResponse(res, true, await accountService.get(currentUser(req).id), "Account");
};

export const updateAccount: Body<UpdateAccountBody> = async (req, res) => {
  const user = await accountService.update(currentUser(req).id, req.body);
  sendResponse(res, true, user, "Your name is saved");
};

export const exportAccount: RequestHandler = async (req, res) => {
  const data = await accountService.exportData(currentUser(req).id);
  res.set("Cache-Control", "private, no-store");
  sendResponse(res, true, data, "Your data");
};

export const deleteAccount: Body<DeleteAccountBody> = async (req, res) => {
  await accountService.remove(currentUser(req).id, req.body);
  clearAuthCookies(res);
  sendResponse(res, true, null, "Your account is deleted");
};
