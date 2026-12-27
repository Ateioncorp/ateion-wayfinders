import { Router } from "express";
import { authorize } from "@/middlewares/authorize.js";
import { validate } from "@/middlewares/validate.js";
import {
  addMember,
  createCohort,
  createSurvey,
  deleteSurvey,
  deleteCohort,
  getCohort,
  getSurveyResults,
  listCohorts,
  listFeedback,
  listMembers,
  listSurveys,
  removeMember,
  updateCohort,
  updateSurvey,
} from "./beta.admin.controller.js";
import {
  addBetaMemberBody,
  adminFeedbackQuery,
  cohortIdParams,
  cohortMemberParams,
  createCohortBody,
  createSurveyBody,
  surveyIdParams,
  updateCohortBody,
  updateSurveyBody,
} from "./beta.admin.validators.js";

/** Mounted under /api/admin/beta. */
export const adminBetaRoutes = Router();
adminBetaRoutes.use(authorize("beta:manage"));

adminBetaRoutes.get("/cohorts", listCohorts);
adminBetaRoutes.post("/cohorts", validate({ body: createCohortBody }), createCohort);
adminBetaRoutes.get("/cohorts/:id", validate({ params: cohortIdParams }), getCohort);
adminBetaRoutes.patch(
  "/cohorts/:id",
  validate({ params: cohortIdParams, body: updateCohortBody }),
  updateCohort,
);
adminBetaRoutes.delete("/cohorts/:id", validate({ params: cohortIdParams }), deleteCohort);
adminBetaRoutes.get(
  "/cohorts/:id/members",
  validate({ params: cohortIdParams }),
  listMembers,
);
adminBetaRoutes.post(
  "/cohorts/:id/members",
  validate({ params: cohortIdParams, body: addBetaMemberBody }),
  addMember,
);
adminBetaRoutes.delete(
  "/cohorts/:id/members/:userId",
  validate({ params: cohortMemberParams }),
  removeMember,
);

adminBetaRoutes.get(
  "/feedback",
  validate({ query: adminFeedbackQuery }),
  listFeedback,
);

adminBetaRoutes.get("/surveys", listSurveys);
adminBetaRoutes.post("/surveys", validate({ body: createSurveyBody }), createSurvey);
adminBetaRoutes.patch(
  "/surveys/:id",
  validate({ params: surveyIdParams, body: updateSurveyBody }),
  updateSurvey,
);
adminBetaRoutes.delete("/surveys/:id", validate({ params: surveyIdParams }), deleteSurvey);
adminBetaRoutes.get(
  "/surveys/:id/results",
  validate({ params: surveyIdParams }),
  getSurveyResults,
);
