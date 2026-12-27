import { describe, expect, it } from "vitest";
import {
  answersMatchSurvey,
  betaFeedbackBody,
  betaSurveyResponseBody,
  parseSurveyQuestions,
} from "./beta.validators.js";
import {
  addBetaMemberBody,
  createCohortBody,
  createSurveyBody,
  updateSurveyBody,
} from "./beta.admin.validators.js";

const questions = [{ label: "Was it useful?", options: ["Yes", "No"] }];

describe("beta validators", () => {
  it("drops malformed stored survey questions", () => {
    expect(
      parseSurveyQuestions([{ label: "Okay", options: ["A", 2, "B"] }, null, { label: "Bad" }]),
    ).toEqual([{ label: "Okay", options: ["A", "B"] }]);
  });

  it("checks one valid option per question in order", () => {
    expect(answersMatchSurvey(questions, ["Yes"])).toBe(true);
    expect(answersMatchSurvey(questions, ["Maybe"])).toBe(false);
    expect(answersMatchSurvey(questions, ["Yes", "No"])).toBe(false);
  });

  it("refuses a very short beta feedback message", () => {
    expect(betaFeedbackBody.safeParse({ kind: "idea", message: "hi" }).success).toBe(false);
    expect(betaFeedbackBody.parse({ kind: "bug", message: "It broke here" })).toEqual({
      kind: "bug",
      message: "It broke here",
    });
  });

  it("requires a non-empty answer list", () => {
    expect(betaSurveyResponseBody.safeParse({ answers: [] }).success).toBe(false);
  });

  it("validates cohort dates and member emails", () => {
    const cohort = createCohortBody.parse({
      name: "Autumn",
      planId: "11111111-1111-4111-8111-111111111111",
      accessEndsAt: "2027-01-15T00:00:00Z",
    });
    expect(cohort.accessEndsAt).toBeInstanceOf(Date);
    expect(
      addBetaMemberBody.safeParse({ email: "learner@example.com" }).success,
    ).toBe(true);
    expect(addBetaMemberBody.safeParse({ email: "nope", role: "admin" }).success).toBe(false);
  });

  it("requires at least two options per survey question", () => {
    expect(
      createSurveyBody.safeParse({
        title: "Beta check",
        questions: [{ label: "Useful?", options: ["Only one"] }],
      }).success,
    ).toBe(false);
    expect(updateSurveyBody.safeParse({}).success).toBe(false);
    expect(updateSurveyBody.parse({ isActive: false })).toEqual({ isActive: false });
  });
});
