import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { resourceAdminService } from "./resources.admin.service.js";
import { resourceImportService } from "./resources.import.service.js";
import type {
  AdminListQuery,
  BulkEditBody,
  CreateResourceBody,
  ImportBody,
  ResourceIdParams,
  ResourceLinkBody,
  ResourceLinkParams,
  RightsBody,
  SetQualityLabelsBody,
  UpdateResourceBody,
  WorkflowTransitionBody,
} from "./resources.validators.js";

type ById<T = unknown> = RequestHandler<ResourceIdParams, unknown, T>;

export const listAdminResources: RequestHandler = async (req, res) => {
  const query = req.query as unknown as AdminListQuery; // parsed by validate
  sendResponse(res, true, await resourceAdminService.list(query), "Resources");
};

export const listLicences: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await resourceAdminService.licences(), "Licences");
};

export const getAdminResource: ById = async (req, res) => {
  sendResponse(res, true, await resourceAdminService.get(req.params.id), "Resource");
};

export const createResource: RequestHandler<object, unknown, CreateResourceBody> = async (
  req,
  res,
) => {
  const resource = await resourceAdminService.create(req.body, currentUser(req));
  sendResponse(res, true, resource, "Saved as a draft", STATUS_CODES.CREATED);
};

export const updateResource: ById<UpdateResourceBody> = async (req, res) => {
  const resource = await resourceAdminService.update(req.params.id, req.body, currentUser(req));
  sendResponse(res, true, resource, "Resource saved");
};

export const setResourceRights: ById<RightsBody> = async (req, res) => {
  const resource = await resourceAdminService.setRights(req.params.id, req.body, currentUser(req));
  sendResponse(res, true, resource, "Rights saved");
};

export const publishResource: ById = async (req, res) => {
  const resource = await resourceAdminService.publish(req.params.id, currentUser(req));
  sendResponse(res, true, resource, "Published");
};

export const archiveResource: ById = async (req, res) => {
  const resource = await resourceAdminService.archive(req.params.id, currentUser(req));
  sendResponse(res, true, resource, "Archived");
};

export const featureResource: ById = async (req, res) => {
  const user = currentUser(req);
  const resource = await resourceAdminService.setHandpicked(req.params.id, true, user);
  sendResponse(res, true, resource, "Added to Handpicked");
};

export const unfeatureResource: ById = async (req, res) => {
  const user = currentUser(req);
  const resource = await resourceAdminService.setHandpicked(req.params.id, false, user);
  sendResponse(res, true, resource, "Removed from Handpicked");
};

export const previewImport: RequestHandler<object, unknown, ImportBody> = async (req, res) => {
  sendResponse(res, true, await resourceImportService.preview(req.body.csv), "Preview");
};

export const runImport: RequestHandler<object, unknown, ImportBody> = async (req, res) => {
  const result = await resourceImportService.run(req.body.csv, currentUser(req).id);
  sendResponse(res, true, result, "Imported as drafts", STATUS_CODES.CREATED);
};

export const transitionResource: ById<WorkflowTransitionBody> = async (req, res) => {
  const resource = await resourceAdminService.transition(
    req.params.id,
    req.body,
    currentUser(req),
  );
  sendResponse(res, true, resource, "Workflow updated");
};

export const setResourceQualityLabels: ById<SetQualityLabelsBody> = async (req, res) => {
  const resource = await resourceAdminService.setQualityLabels(
    req.params.id,
    req.body.labelIds,
    currentUser(req),
  );
  sendResponse(res, true, resource, "Quality labels saved");
};

export const bulkEditResources: RequestHandler<object, unknown, BulkEditBody> = async (
  req,
  res,
) => {
  const result = await resourceAdminService.bulkEdit(req.body, currentUser(req));
  sendResponse(res, true, result, "Resources updated");
};

export const listResourceLinks: ById = async (req, res) => {
  sendResponse(res, true, await resourceAdminService.listLinks(req.params.id), "Links");
};

export const addResourceLink: ById<ResourceLinkBody> = async (req, res) => {
  const link = await resourceAdminService.addLink(req.params.id, req.body, currentUser(req));
  sendResponse(res, true, link, "Link added", STATUS_CODES.CREATED);
};

export const removeResourceLink: RequestHandler<ResourceLinkParams> = async (req, res) => {
  await resourceAdminService.removeLink(req.params.id, req.params.linkId, currentUser(req));
  sendResponse(res, true, null, "Link removed");
};