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
  LibraryListQuery,
  LibraryResourceParams,
  UpdateCollectionBody,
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
