import type { Prisma } from "@/generated/prisma/client.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import type {
  BetaFeedbackBody,
  BetaSurveyResponseBody,
} from "./beta.validators.js";
import {
  answersMatchSurvey,
  parseSurveyQuestions,
  type SurveyQuestion,
} from "./beta.validators.js";

type Db = typeof prisma | Prisma.TransactionClient;

const notBeta = () =>
  new ApiError("Beta tools are for people in an active beta cohort", STATUS_CODES.FORBIDDEN);

const activeBetaWhere = (userId: string, now = new Date()) =>
  ({
    userId,
    status: "active",
    startsAt: { lte: now },
    endsAt: { gt: now },
    source: "beta_cohort",
    betaCohort: { is: { accessEndsAt: { gt: now } } },
  }) satisfies Prisma.EntitlementWhereInput;

/** The one check for beta membership. Ended cohorts lock at once, even before the expiry job. */
export const activeBetaMembership = (db: Db, userId: string, now = new Date()) =>
  db.entitlement.findFirst({
    where: activeBetaWhere(userId, now),
    select: {
      id: true,
      betaCohortId: true,
      startsAt: true,
      endsAt: true,
      betaCohort: { select: { id: true, name: true, accessEndsAt: true } },
    },
    orderBy: { startsAt: "desc" },
  });

export const betaService = {
  async status(userId: string) {
    const rows = await prisma.entitlement.findMany({
      where: activeBetaWhere(userId),
      select: {
        startsAt: true,
        endsAt: true,
        betaCohort: { select: { id: true, name: true, accessEndsAt: true } },
      },
      orderBy: { startsAt: "desc" },
    });
    return {
      isBeta: rows.length > 0,
      cohorts: rows.flatMap(({ startsAt, endsAt, betaCohort }) =>
        betaCohort
          ? [
              {
                id: betaCohort.id,
                name: betaCohort.name,
                accessEndsAt: betaCohort.accessEndsAt,
                startsAt,
                endsAt,
              },
            ]
          : [],
      ),
    };
  },

  async submitFeedback(userId: string, body: BetaFeedbackBody) {
    const membership = await activeBetaMembership(prisma, userId);
    if (!membership) throw notBeta();
    return prisma.betaFeedback.create({
      data: {
        userId,
        cohortId: membership.betaCohortId,
        kind: body.kind,
        message: body.message,
      },
      select: { id: true, kind: true, message: true, createdAt: true },
    });
  },

  async surveys(userId: string) {
    const membership = await activeBetaMembership(prisma, userId);
    if (!membership) throw notBeta();
    const now = new Date();
    const surveys = await prisma.betaSurvey.findMany({
      where: {
        isActive: true,
        OR: [{ closesAt: null }, { closesAt: { gt: now } }],
      },
      select: {
        id: true,
        title: true,
        description: true,
        questions: true,
        closesAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    const responses =
      surveys.length === 0
        ? []
        : await prisma.betaSurveyResponse.findMany({
            where: { userId, surveyId: { in: surveys.map(({ id }) => id) } },
            select: { surveyId: true },
          });
    const answered = new Set(responses.map(({ surveyId }) => surveyId));
    return surveys.map((survey) => ({
      ...survey,
      questions: parseSurveyQuestions(survey.questions),
      answered: answered.has(survey.id),
    }));
  },

  async respond(userId: string, surveyId: string, body: BetaSurveyResponseBody) {
    const membership = await activeBetaMembership(prisma, userId);
    if (!membership) throw notBeta();
    const now = new Date();
    const survey = await prisma.betaSurvey.findFirst({
      where: {
        id: surveyId,
        isActive: true,
        OR: [{ closesAt: null }, { closesAt: { gt: now } }],
      },
      select: { id: true, questions: true },
    });
    if (!survey) {
      throw new ApiError("This survey is closed", STATUS_CODES.NOT_FOUND);
    }
    const questions: SurveyQuestion[] = parseSurveyQuestions(survey.questions);
    if (!answersMatchSurvey(questions, body.answers)) {
      throw new ApiError(
        "Answer each question with one of its options",
        STATUS_CODES.BAD_REQUEST,
      );
    }
    const existing = await prisma.betaSurveyResponse.findUnique({
      where: { surveyId_userId: { surveyId, userId } },
      select: { id: true },
    });
    if (existing) {
      throw new ApiError("You already answered this survey", STATUS_CODES.CONFLICT);
    }
    return prisma.betaSurveyResponse.create({
      data: { surveyId, userId, answers: body.answers },
      select: { id: true, surveyId: true, createdAt: true },
    });
  },
};
