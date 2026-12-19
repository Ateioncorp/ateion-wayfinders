import { Router } from "express";
import { listCategories } from "./categories.controller.js";

export const categoryRoutes = Router();

categoryRoutes.get("/", listCategories);
