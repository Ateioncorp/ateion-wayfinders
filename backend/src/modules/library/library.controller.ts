import type { Request, RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { libraryService } from "./library.service.js";
import type {
  AddItemBody,
  CollectionItemParams,
  CollectionParams,
  CreateCollectionBody,
  CreateGoalBody,
  GoalIdParams,
  GoalListQuery,
  LibraryListQuery,
  LibraryResourceParams,
  ResourceProgressBody,
  UpdateCollectionBody,
  UpdateGoalBody,
} from "./library.validators.js";

const listQuery = (req: Request) => req.query as unknown as LibraryListQuery; // parsed by validate

export const listSaved: RequestHandler = async (req, res) => {
  sendResponse(res, true, await libraryService.saved(currentUser(req).id, listQuery(req)), "Saved");
};

export const listSavedIds: RequestHandler = async (req, res) => {
  sendResponse(res, true, await libraryService.savedIds(currentUser(req).id), "Saved");
};

export const listRecent: RequestHandler = async (req, res) => {
  const recent = await libraryService.recent(currentUser(req).id, listQuery(req));
  sendResponse(res, true, recent, "Recently viewed");
};

export const saveResource: RequestHandler<LibraryResourceParams> = async (req, res) => {
  await libraryService.save(currentUser(req).id, req.params.resourceId);
  sendResponse(res, true, null, "Saved to your library");
};

export const unsaveResource: RequestHandler<LibraryResourceParams> = async (req, res) => {
  await libraryService.unsave(currentUser(req).id, req.params.resourceId);
  sendResponse(res, true, null, "Removed from your library");
};

export const recordView: RequestHandler<LibraryResourceParams> = async (req, res) => {
  await libraryService.recordView(currentUser(req).id, req.params.resourceId);
  sendResponse(res, true, null, "Noted");
};

export const clearHistory: RequestHandler = async (req, res) => {
  await libraryService.clearHistory(currentUser(req).id);
  sendResponse(res, true, null, "Your history is cleared");
};

export const listCollections: RequestHandler = async (req, res) => {
  sendResponse(res, true, await libraryService.collections(currentUser(req).id), "Collections");
};

export const getCollection: RequestHandler<CollectionParams> = async (req, res) => {
  const collection = await libraryService.collection(req.params.id, currentUser(req).id);
  sendResponse(res, true, collection, "Collection");
};

export const createCollection: RequestHandler<object, unknown, CreateCollectionBody> = async (
  req,
  res,
) => {
  const collection = await libraryService.createCollection(currentUser(req).id, req.body);
  sendResponse(res, true, collection, "Collection created", STATUS_CODES.CREATED);
};

export const updateCollection: RequestHandler<
  CollectionParams,
  unknown,
  UpdateCollectionBody
> = async (req, res) => {
  const userId = currentUser(req).id;
  const collection = await libraryService.updateCollection(req.params.id, userId, req.body);
  sendResponse(res, true, collection, "Collection saved");
};

export const deleteCollection: RequestHandler<CollectionParams> = async (req, res) => {
  await libraryService.deleteCollection(req.params.id, currentUser(req).id);
  sendResponse(res, true, null, "Collection deleted");
};

export const addCollectionItem: RequestHandler<CollectionParams, unknown, AddItemBody> = async (
  req,
  res,
) => {
  await libraryService.addItem(req.params.id, currentUser(req).id, req.body.resourceId);
  sendResponse(res, true, null, "Added to the collection");
};

export const removeCollectionItem: RequestHandler<CollectionItemParams> = async (req, res) => {
  const { id, resourceId } = req.params;
  await libraryService.removeItem(id, currentUser(req).id, resourceId);
  sendResponse(res, true, null, "Removed from the collection");
};

export const setProgress: RequestHandler<
  LibraryResourceParams,
  unknown,
  ResourceProgressBody
> = async (req, res) => {
  const progress = await libraryService.setProgress(
    currentUser(req).id,
    req.params.resourceId,
    req.body,
  );
  sendResponse(res, true, progress, "Progress saved");
};

export const listProgress: RequestHandler = async (req, res) => {
  sendResponse(
    res,
    true,
    await libraryService.progress(currentUser(req).id, listQuery(req)),
    "Progress",
  );
};

export const listNotes: RequestHandler = async (req, res) => {
  sendResponse(
    res,
    true,
    await libraryService.notes(currentUser(req).id, listQuery(req)),
    "Notes",
  );
};

export const listHistory: RequestHandler = async (req, res) => {
  sendResponse(
    res,
    true,
    await libraryService.history(currentUser(req).id, listQuery(req)),
    "History",
  );
};

export const listGoals: RequestHandler = async (req, res) => {
  const query = req.query as unknown as GoalListQuery; // parsed by validate
  sendResponse(res, true, await libraryService.goals(currentUser(req).id, query), "Goals");
};

export const createGoal: RequestHandler<object, unknown, CreateGoalBody> = async (req, res) => {
  const goal = await libraryService.createGoal(currentUser(req).id, req.body);
  sendResponse(res, true, goal, "Goal created", STATUS_CODES.CREATED);
};

export const updateGoal: RequestHandler<GoalIdParams, unknown, UpdateGoalBody> = async (
  req,
  res,
) => {
  const goal = await libraryService.updateGoal(currentUser(req).id, req.params.id, req.body);
  sendResponse(res, true, goal, "Goal saved");
};

export const deleteGoal: RequestHandler<GoalIdParams> = async (req, res) => {
  await libraryService.deleteGoal(currentUser(req).id, req.params.id);
  sendResponse(res, true, null, "Goal deleted");
};
