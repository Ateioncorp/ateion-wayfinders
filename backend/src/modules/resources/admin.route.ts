import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import {
  addResourceLink,
  archiveResource,
  bulkEditResources,
  createResource,
  featureResource,
  getAdminResource,
  listAdminResources,
  listLicences,
  listResourceLinks,
  previewImport,
  publishResource,
  removeResourceLink,
  runImport,
  setResourceQualityLabels,
  setResourceRights,
  transitionResource,
  unfeatureResource,
  updateResource,
} from "./resources.admin.controller.js";
import {
  adminListQuery,
  bulkEditBody,
  createResourceBody,
  importBody,
  resourceIdParams,
  resourceLinkBody,
  resourceLinkParams,
  rightsBody,
  setQualityLabelsBody,
  updateResourceBody,
  workflowTransitionBody,
} from "./resources.validators.js";

/** Mounted under /api/admin/resources, where authenticate has already run. */
export const adminResourceRoutes = Router();

const canRead = authorize("resource:edit", "resource:review", "resource:publish");
const canEdit = authorize("resource:edit");
const canReview = authorize("resource:review");
const canPublish = authorize("resource:publish");
const byId = validate({ params: resourceIdParams });

adminResourceRoutes.get("/", canRead, validate({ query: adminListQuery }), listAdminResources);
adminResourceRoutes.post("/", canEdit, validate({ body: createResourceBody }), createResource);
adminResourceRoutes.patch(
  "/bulk",
  canEdit,
  validate({ body: bulkEditBody }),
  bulkEditResources,
);
adminResourceRoutes.get("/licences", canRead, listLicences);
// The larger body these two need is allowed in app.ts.
adminResourceRoutes.post("/import/preview", canEdit, validate({ body: importBody }), previewImport);
adminResourceRoutes.post("/import", canEdit, validate({ body: importBody }), runImport);
adminResourceRoutes.get("/:id", canRead, byId, getAdminResource);
adminResourceRoutes.patch(
  "/:id",
  canEdit,
  validate({ params: resourceIdParams, body: updateResourceBody }),
  updateResource,
);
adminResourceRoutes.post(
  "/:id/transition",
  authorize("resource:edit", "resource:review", "resource:publish"),
  validate({ params: resourceIdParams, body: workflowTransitionBody }),
  transitionResource,
);
adminResourceRoutes.put(
  "/:id/quality-labels",
  canEdit,
  validate({ params: resourceIdParams, body: setQualityLabelsBody }),
  setResourceQualityLabels,
);
adminResourceRoutes.get("/:id/links", canRead, byId, listResourceLinks);
adminResourceRoutes.post(
  "/:id/links",
  canEdit,
  validate({ params: resourceIdParams, body: resourceLinkBody }),
  addResourceLink,
);
adminResourceRoutes.delete(
  "/:id/links/:linkId",
  canEdit,
  validate({ params: resourceLinkParams }),
  removeResourceLink,
);
adminResourceRoutes.post(
  "/:id/rights",
  canReview,
  validate({ params: resourceIdParams, body: rightsBody }),
  setResourceRights,
);
adminResourceRoutes.post("/:id/publish", canPublish, byId, publishResource);
adminResourceRoutes.post("/:id/archive", canPublish, byId, archiveResource);
adminResourceRoutes.post("/:id/handpicked", canPublish, byId, featureResource);
adminResourceRoutes.delete("/:id/handpicked", canPublish, byId, unfeatureResource);
