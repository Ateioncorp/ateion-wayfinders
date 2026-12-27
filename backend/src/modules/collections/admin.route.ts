import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import {
  createCuratedCollection,
  deleteCuratedCollection,
  getAdminCollection,
  listAdminCollections,
  setCuratedCollectionItems,
  updateCuratedCollection,
} from "./collections.controller.js";
import {
  createCuratedCollectionBody,
  curatedCollectionIdParams,
  setCollectionItemsBody,
  updateCuratedCollectionBody,
} from "./collections.validators.js";

/** Mounted under /api/admin/collections. */
export const adminCollectionRoutes = Router();
adminCollectionRoutes.use(authorize("collection:manage"));

adminCollectionRoutes.get("/", listAdminCollections);
adminCollectionRoutes.post(
  "/",
  validate({ body: createCuratedCollectionBody }),
  createCuratedCollection,
);
adminCollectionRoutes.get(
  "/:id",
  validate({ params: curatedCollectionIdParams }),
  getAdminCollection,
);
adminCollectionRoutes.patch(
  "/:id",
  validate({ params: curatedCollectionIdParams, body: updateCuratedCollectionBody }),
  updateCuratedCollection,
);
adminCollectionRoutes.delete(
  "/:id",
  validate({ params: curatedCollectionIdParams }),
  deleteCuratedCollection,
);
adminCollectionRoutes.put(
  "/:id/items",
  validate({ params: curatedCollectionIdParams, body: setCollectionItemsBody }),
  setCuratedCollectionItems,
);
