import { Router } from "express";
import { validate } from "@/middlewares/validate.js";
import {
  getPublicCollection,
  listPublicCollections,
} from "./collections.controller.js";
import { collectionSlugParams } from "./collections.validators.js";

/** Public curated collections (no personal data). */
export const collectionRoutes = Router();
collectionRoutes.get("/", listPublicCollections);
collectionRoutes.get(
  "/:slug",
  validate({ params: collectionSlugParams }),
  getPublicCollection,
);
