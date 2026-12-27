import { z } from "zod";
import { BetaFeedbackKind } from "@/generated/prisma/enums.js";
import { paginationQuery } from "@/utils/pagination.js";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((text) => text || null)
    .nullable();

const optionalFilter = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

export const cohortIdParams = z.object({ id: z.uuid() });
export const cohortMemberParams = z.object({ id: z.uuid(), userId: z.uuid() });

export const createCohortBody = z.object({
  name: z.string().trim().min(2, "Name this cohort").max(120),
  planId: z.uuid(),
  accessEndsAt: z.coerce.date(),
  maxMembers: z.number().int().min(1).max(100_000).nullable().optional(),
});

export const updateCohortBody = createCohortBody
  .partial()
  .refine((value) => Object.values(value).some((one) => one !== undefined), {
    message: "Choose something to change",
  });

export const addBetaMemberBody = z
  .object({
    email: z
      .string()
      .trim()
      .pipe(z.email("Enter an email like name@example.com").max(254)),
  })
  .strict();

export const adminFeedbackQuery = z.object({
  ...paginationQuery,
  kind: optionalFilter(z.enum(BetaFeedbackKind)),
  cohortId: optionalFilter(z.uuid()),
});

export const surveyIdParams = z.object({ id: z.uuid() });

const surveyQuestions = z
  .array(
    z.object({
      label: z.string().trim().min(2, "Write the question").max(300),
      options: z
        .array(z.string().trim().min(1, "Fill in the option").max(200))
        .min(2, "Give at least two options")
        .max(10),
    }),
  )
  .min(1, "Add at least one question")
  .max(20);

const surveyFieldShape = {
  title: z.string().trim().min(2, "Name the survey").max(200),
  description: optionalText(1000),
  questions: surveyQuestions,
  isActive: z.boolean(),
  closesAt: z.coerce.date().nullable(),
};

export const createSurveyBody = z.object({
  ...surveyFieldShape,
  description: surveyFieldShape.description.optional(),
  isActive: surveyFieldShape.isActive.default(true),
  closesAt: surveyFieldShape.closesAt.optional(),
});

export const updateSurveyBody = z
  .object({
    title: surveyFieldShape.title.optional(),
    description: surveyFieldShape.description.optional(),
    questions: surveyFieldShape.questions.optional(),
    isActive: surveyFieldShape.isActive.optional(),
    closesAt: surveyFieldShape.closesAt.optional(),
  })
  .refine((value) => Object.values(value).some((one) => one !== undefined), {
    message: "Choose something to change",
  });

export type CohortIdParams = z.infer<typeof cohortIdParams>;
export type CohortMemberParams = z.infer<typeof cohortMemberParams>;
export type CreateCohortBody = z.infer<typeof createCohortBody>;
export type UpdateCohortBody = z.infer<typeof updateCohortBody>;
export type AddBetaMemberBody = z.infer<typeof addBetaMemberBody>;
export type AdminFeedbackQuery = z.infer<typeof adminFeedbackQuery>;
export type SurveyIdParams = z.infer<typeof surveyIdParams>;
export type CreateSurveyBody = z.infer<typeof createSurveyBody>;
export type UpdateSurveyBody = z.infer<typeof updateSurveyBody>;
