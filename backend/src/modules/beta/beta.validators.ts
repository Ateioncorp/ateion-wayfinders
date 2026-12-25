import { z } from "zod";
import { BetaFeedbackKind } from "@/generated/prisma/enums.js";

export interface SurveyQuestion {
  label: string;
  options: string[];
}

/** Reads survey questions stored as JSON. Bad rows are dropped instead of trusted. */
export const parseSurveyQuestions = (value: unknown): SurveyQuestion[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const { label, options } = row as { label?: unknown; options?: unknown };
    if (typeof label !== "string" || !Array.isArray(options)) return [];
    const clean = options.filter((option): option is string => typeof option === "string");
    return clean.length > 0 ? [{ label, options: clean }] : [];
  });
};

/** One chosen option per question, in the survey's order. */
export const answersMatchSurvey = (questions: SurveyQuestion[], answers: string[]) =>
  questions.length === answers.length &&
  questions.every((question, index) => question.options.includes(answers[index]!));

export const betaFeedbackBody = z.object({
  kind: z.enum(BetaFeedbackKind),
  message: z.string().trim().min(5, "Tell us a little more").max(2000),
});

export const betaSurveyIdParams = z.object({ id: z.uuid() });
export const betaSurveyResponseBody = z.object({
  answers: z.array(z.string().trim().min(1).max(200)).min(1).max(20),
});

export type BetaFeedbackBody = z.infer<typeof betaFeedbackBody>;
export type BetaSurveyIdParams = z.infer<typeof betaSurveyIdParams>;
export type BetaSurveyResponseBody = z.infer<typeof betaSurveyResponseBody>;
