import type { RequestHandler } from "express";
import { sendResponse } from "@/utils/response.js";
import { categoryService } from "./categories.service.js";

export const listCategories: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await categoryService.listTree(), "Categories");
};
