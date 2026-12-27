import type { RequestHandler } from "express";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { betaService } from "./beta.service.js";
import type {
  BetaFeedbackBody,
  BetaSurveyIdParams,
  BetaSurveyResponseBody,
} from "./beta.validators.js";

export const getBetaStatus: RequestHandler = async (req, res) => {
  sendResponse(res, true, await betaService.status(currentUser(req).id), "Beta status");
};

export const submitBetaFeedback: RequestHandler<object, unknown, BetaFeedbackBody> = async (
  req,
  res,
) => {
  const feedback = await betaService.submitFeedback(currentUser(req).id, req.body);
  sendResponse(res, true, feedback, "Thank you for the feedback", STATUS_CODES.CREATED);
};

export const listBetaSurveys: RequestHandler = async (req, res) => {
  sendResponse(res, true, await betaService.surveys(currentUser(req).id), "Surveys");
};

export const respondBetaSurvey: RequestHandler<
  BetaSurveyIdParams,
  unknown,
  BetaSurveyResponseBody
> = async (req, res) => {
  const response = await betaService.respond(
    currentUser(req).id,
    req.params.id,
    req.body,
  );
  sendResponse(res, true, response, "Survey submitted", STATUS_CODES.CREATED);
};
