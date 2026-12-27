import { Router } from "express";
import { authenticate } from "@/middlewares/authenticate.js";
import { validate } from "@/middlewares/validate.js";
import * as library from "./library.controller.js";
import {
  addItemBody,
  collectionItemParams,
  collectionParams,
  createCollectionBody,
  createGoalBody,
  goalIdParams,
  goalListQuery,
  libraryListQuery,
  libraryResourceParams,
  resourceProgressBody,
  updateCollectionBody,
  updateGoalBody,
} from "./library.validators.js";

/** Everything here belongs to the signed-in person. */
export const libraryRoutes = Router();

libraryRoutes.use(authenticate);

const byResource = validate({ params: libraryResourceParams });

libraryRoutes.get("/saved", validate({ query: libraryListQuery }), library.listSaved);
libraryRoutes.get("/saved/ids", library.listSavedIds);
libraryRoutes.post("/saved/:resourceId", byResource, library.saveResource);
libraryRoutes.delete("/saved/:resourceId", byResource, library.unsaveResource);

libraryRoutes.get("/recent", validate({ query: libraryListQuery }), library.listRecent);
libraryRoutes.delete("/recent", library.clearHistory);
libraryRoutes.post("/recent/:resourceId", byResource, library.recordView);

libraryRoutes.get("/collections", library.listCollections);
libraryRoutes.post(
  "/collections",
  validate({ body: createCollectionBody }),
  library.createCollection,
);
libraryRoutes.get(
  "/collections/:id",
  validate({ params: collectionParams }),
  library.getCollection,
);
libraryRoutes.patch(
  "/collections/:id",
  validate({ params: collectionParams, body: updateCollectionBody }),
  library.updateCollection,
);
libraryRoutes.delete(
  "/collections/:id",
  validate({ params: collectionParams }),
  library.deleteCollection,
);
libraryRoutes.post(
  "/collections/:id/items",
  validate({ params: collectionParams, body: addItemBody }),
  library.addCollectionItem,
);
libraryRoutes.delete(
  "/collections/:id/items/:resourceId",
  validate({ params: collectionItemParams }),
  library.removeCollectionItem,
);

libraryRoutes.put(
  "/progress/:resourceId",
  validate({ params: libraryResourceParams, body: resourceProgressBody }),
  library.setProgress,
);
libraryRoutes.get("/progress", validate({ query: libraryListQuery }), library.listProgress);
libraryRoutes.get("/notes", validate({ query: libraryListQuery }), library.listNotes);
libraryRoutes.get("/history", validate({ query: libraryListQuery }), library.listHistory);

libraryRoutes.get("/goals", validate({ query: goalListQuery }), library.listGoals);
libraryRoutes.post("/goals", validate({ body: createGoalBody }), library.createGoal);
libraryRoutes.patch(
  "/goals/:id",
  validate({ params: goalIdParams, body: updateGoalBody }),
  library.updateGoal,
);
libraryRoutes.delete("/goals/:id", validate({ params: goalIdParams }), library.deleteGoal);
