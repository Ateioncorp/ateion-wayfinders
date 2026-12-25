import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { betaAdminService } from "./beta.admin.service.js";
import type {
  AddBetaMemberBody,
  AdminFeedbackQuery,
  CohortIdParams,
  CohortMemberParams,
  CreateCohortBody,
  CreateSurveyBody,
  SurveyIdParams,
  UpdateCohortBody,
  UpdateSurveyBody,
} from "./beta.admin.validators.js";

export const listCohorts: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await betaAdminService.listCohorts(), "Beta cohorts");
};

export const getCohort: RequestHandler<CohortIdParams> = async (req, res) => {
  sendResponse(res, true, await betaAdminService.getCohort(req.params.id), "Beta cohort");
};

export const createCohort: RequestHandler<object, unknown, CreateCohortBody> = async (
  req,
  res,
) => {
  const cohort = await betaAdminService.createCohort(req.body, currentUser(req).id);
  sendResponse(res, true, cohort, "Beta cohort created", STATUS_CODES.CREATED);
};

export const updateCohort: RequestHandler<CohortIdParams, unknown, UpdateCohortBody> = async (
  req,
  res,
) => {
  const cohort = await betaAdminService.updateCohort(
    req.params.id,
    req.body,
    currentUser(req).id,
  );
  sendResponse(res, true, cohort, "Beta cohort saved");
};

export const deleteCohort: RequestHandler<CohortIdParams> = async (req, res) => {
  await betaAdminService.deleteCohort(req.params.id, currentUser(req).id);
  sendResponse(res, true, null, "Beta cohort deleted and access ended");
};

export const listMembers: RequestHandler<CohortIdParams> = async (req, res) => {
  sendResponse(res, true, await betaAdminService.members(req.params.id), "Beta members");
};

export const addMember: RequestHandler<CohortIdParams, unknown, AddBetaMemberBody> = async (
  req,
  res,
) => {
  const member = await betaAdminService.addMember(
    req.params.id,
    req.body,
    currentUser(req).id,
  );
  sendResponse(res, true, member, "Beta member added", STATUS_CODES.CREATED);
};

export const removeMember: RequestHandler<CohortMemberParams> = async (req, res) => {
  await betaAdminService.removeMember(
    req.params.id,
    req.params.userId,
    currentUser(req).id,
  );
  sendResponse(res, true, null, "Beta member removed");
};

export const listFeedback: RequestHandler = async (req, res) => {
  const query = req.query as unknown as AdminFeedbackQuery; // parsed by validate
  sendResponse(res, true, await betaAdminService.listFeedback(query), "Beta feedback");
};

export const listSurveys: RequestHandler = async (_req, res) => {
  sendResponse(res, true, await betaAdminService.listSurveys(), "Beta surveys");
};

export const createSurvey: RequestHandler<object, unknown, CreateSurveyBody> = async (
  req,
  res,
) => {
  const survey = await betaAdminService.createSurvey(req.body, currentUser(req).id);
  sendResponse(res, true, survey, "Survey created", STATUS_CODES.CREATED);
};

export const updateSurvey: RequestHandler<SurveyIdParams, unknown, UpdateSurveyBody> = async (
  req,
  res,
) => {
  const survey = await betaAdminService.updateSurvey(
    req.params.id,
    req.body,
    currentUser(req).id,
  );
  sendResponse(res, true, survey, "Survey saved");
};

export const deleteSurvey: RequestHandler<SurveyIdParams> = async (req, res) => {
  await betaAdminService.deleteSurvey(req.params.id, currentUser(req).id);
  sendResponse(res, true, null, "Survey deleted");
};

export const getSurveyResults: RequestHandler<SurveyIdParams> = async (req, res) => {
  sendResponse(res, true, await betaAdminService.surveyResults(req.params.id), "Results");
};
