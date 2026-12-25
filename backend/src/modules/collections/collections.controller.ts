import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { collectionsService } from "./collections.service.js";
import type {
  CollectionSlugParams,
  CreateCuratedCollectionBody,
  CuratedCollectionIdParams,
  SetCollectionItemsBody,
  UpdateCuratedCollectionBody,
} from "./collections.validators.js";

export const listPublicCollections: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await collectionsService.publicList(), "Collections");
};

export const getPublicCollection: RequestHandler<CollectionSlugParams> = async (req, res) => {
  sendResponse(res, true, await collectionsService.publicGet(req.params.slug), "Collection");
};

export const listAdminCollections: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await collectionsService.adminList(), "Collections");
};

export const getAdminCollection: RequestHandler<CuratedCollectionIdParams> = async (req, res) => {
  sendResponse(res, true, await collectionsService.adminGet(req.params.id), "Collection");
};

export const createCuratedCollection: RequestHandler<
  object,
  unknown,
  CreateCuratedCollectionBody
> = async (req, res) => {
  const collection = await collectionsService.create(req.body, currentUser(req).id);
  sendResponse(res, true, collection, "Collection created", STATUS_CODES.CREATED);
};

export const updateCuratedCollection: RequestHandler<
  CuratedCollectionIdParams,
  unknown,
  UpdateCuratedCollectionBody
> = async (req, res) => {
  const collection = await collectionsService.update(
    req.params.id,
    req.body,
    currentUser(req).id,
  );
  sendResponse(res, true, collection, "Collection saved");
};

export const deleteCuratedCollection: RequestHandler<CuratedCollectionIdParams> = async (
  req,
  res,
) => {
  await collectionsService.remove(req.params.id, currentUser(req).id);
  sendResponse(res, true, null, "Collection deleted");
};

export const setCuratedCollectionItems: RequestHandler<
  CuratedCollectionIdParams,
  unknown,
  SetCollectionItemsBody
> = async (req, res) => {
  const collection = await collectionsService.setItems(
    req.params.id,
    req.body,
    currentUser(req).id,
  );
  sendResponse(res, true, collection, "Items saved");
};
