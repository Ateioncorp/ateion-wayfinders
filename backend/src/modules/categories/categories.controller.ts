import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { categoryService } from "./categories.service.js";
import type {
  CategoryIdParams,
  CreateCategoryBody,
  UpdateCategoryBody,
} from "./categories.validators.js";

export const listCategories: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await categoryService.listTree(), "Categories");
};

export const listAdminCategories: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await categoryService.listForAdmin(), "Categories");
};

export const createCategory: RequestHandler<object, unknown, CreateCategoryBody> = async (
  req,
  res,
) => {
  const category = await categoryService.create(req.body, currentUser(req).id);
  sendResponse(res, true, category, "Category created", STATUS_CODES.CREATED);
};

export const updateCategory: RequestHandler<CategoryIdParams, unknown, UpdateCategoryBody> = async (
  req,
  res,
) => {
  const category = await categoryService.update(req.params.id, req.body, currentUser(req).id);
  sendResponse(res, true, category, "Category saved");
};

export const deleteCategory: RequestHandler<CategoryIdParams> = async (req, res) => {
  await categoryService.remove(req.params.id, currentUser(req).id);
  sendResponse(res, true, null, "Category deleted");
};
