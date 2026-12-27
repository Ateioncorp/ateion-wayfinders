import { Router } from "express";
import { authenticate } from "@/middlewares/authenticate.js";
import { validate } from "@/middlewares/validate.js";
import {
  getBetaStatus,
  listBetaSurveys,
  respondBetaSurvey,
  submitBetaFeedback,
} from "./beta.controller.js";
import {
  betaFeedbackBody,
  betaSurveyIdParams,
  betaSurveyResponseBody,
} from "./beta.validators.js";

/** Beta tools for signed-in people. Every route checks active beta membership on the server. */
export const betaRoutes = Router();
betaRoutes.use(authenticate);

betaRoutes.get("/status", getBetaStatus);
betaRoutes.post("/feedback", validate({ body: betaFeedbackBody }), submitBetaFeedback);
betaRoutes.get("/surveys", listBetaSurveys);
betaRoutes.post(
  "/surveys/:id/responses",
  validate({ params: betaSurveyIdParams, body: betaSurveyResponseBody }),
  respondBetaSurvey,
);
