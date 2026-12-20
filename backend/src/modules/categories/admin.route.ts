import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import {
  createCategory,
  deleteCategory,
  listAdminCategories,
  updateCategory,
} from "./categories.controller.js";
import {
  categoryIdParams,
  createCategoryBody,
  updateCategoryBody,
} from "./categories.validators.js";

/** Mounted under /api/admin/categories, where authenticate has already run. */
export const adminCategoryRoutes = Router();

adminCategoryRoutes.use(authorize("category:manage"));

adminCategoryRoutes.get("/", listAdminCategories);
adminCategoryRoutes.post("/", validate({ body: createCategoryBody }), createCategory);
adminCategoryRoutes.patch(
  "/:id",
  validate({ params: categoryIdParams, body: updateCategoryBody }),
  updateCategory,
);
adminCategoryRoutes.delete("/:id", validate({ params: categoryIdParams }), deleteCategory);
