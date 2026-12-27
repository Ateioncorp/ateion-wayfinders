import { Prisma, type PrismaClient } from "@/generated/prisma/client.js";
import { recordAudit } from "@/lib/audit.js";
import { betaCohortWelcomeMail } from "@/lib/emailTemplates.js";
import { sendMail } from "@/lib/mailer.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { paginated, toSkipTake } from "@/utils/pagination.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { parseSurveyQuestions } from "./beta.validators.js";
import type {
  AddBetaMemberBody,
  AdminFeedbackQuery,
  CreateCohortBody,
  CreateSurveyBody,
  UpdateCohortBody,
  UpdateSurveyBody,
} from "./beta.admin.validators.js";

type Tx = Prisma.TransactionClient;
type Db = typeof prisma | Tx | PrismaClient;

const cohortNotFound = () =>
  new ApiError("We could not find that beta cohort", STATUS_CODES.NOT_FOUND);

const surveyFields = {
  id: true,
  title: true,
  description: true,
  questions: true,
  isActive: true,
  closesAt: true,
  createdAt: true,
  _count: { select: { responses: true } },
} as const;

const memberFields = {
  id: true,
  status: true,
  startsAt: true,
  endsAt: true,
  revokedAt: true,
  createdAt: true,
  user: { select: { id: true, email: true, displayName: true } },
} satisfies Prisma.EntitlementSelect;

const cohortDetail = (db: Db, id: string) =>
  db.betaCohort.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      accessEndsAt: true,
      maxMembers: true,
      createdAt: true,
      plan: { select: { id: true, code: true, name: true } },
      entitlements: {
        where: { status: "active" },
        select: { id: true },
      },
    },
  });

const activeMemberCount = (tx: Tx | typeof prisma, cohortId: string) =>
  tx.entitlement.count({
    where: { betaCohortId: cohortId, status: "active", endsAt: { gt: new Date() } },
  });

const ensurePlan = async (db: Tx, planId: string) => {
  const plan = await db.plan.findUnique({
    where: { id: planId },
    select: { id: true, isActive: true },
  });
  if (!plan) throw new ApiError("Choose a plan from the list", STATUS_CODES.BAD_REQUEST);
  if (!plan.isActive) {
    throw new ApiError("That plan is switched off", STATUS_CODES.BAD_REQUEST);
  }
  return plan;
};

const refreshCohort = async (db: Db, id: string) => {
  const row = await cohortDetail(db, id);
  if (!row) throw cohortNotFound();
  const { entitlements, ...cohort } = row;
  return { ...cohort, memberCount: entitlements.length };
};

export const betaAdminService = {
  async listCohorts() {
    const rows = await prisma.betaCohort.findMany({
      select: {
        id: true,
        name: true,
        accessEndsAt: true,
        maxMembers: true,
        createdAt: true,
        plan: { select: { id: true, code: true, name: true } },
        entitlements: {
          where: { status: "active" },
          select: { status: true },
        },
      },
      orderBy: [{ accessEndsAt: "desc" }, { name: "asc" }],
    });
    return rows.map(({ entitlements, ...cohort }) => ({
      ...cohort,
      memberCount: entitlements.length,
    }));
  },

  getCohort: (id: string) => refreshCohort(prisma, id),

  createCohort: (body: CreateCohortBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const now = new Date();
      if (body.accessEndsAt <= now) {
        throw new ApiError("The end date must be in the future", STATUS_CODES.BAD_REQUEST);
      }
      await ensurePlan(tx, body.planId);
      const cohort = await tx.betaCohort.create({
        data: {
          name: body.name,
          planId: body.planId,
          accessEndsAt: body.accessEndsAt,
          maxMembers: body.maxMembers ?? null,
        },
        select: { id: true },
      });
      await recordAudit(tx, {
        actorUserId,
        action: "beta_cohort.create",
        entityType: "beta_cohort",
        entityId: cohort.id,
      });
      return refreshCohort(tx, cohort.id);
    }),

  updateCohort: (id: string, body: UpdateCohortBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.betaCohort.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!before) throw cohortNotFound();
      if (body.accessEndsAt !== undefined && body.accessEndsAt <= new Date()) {
        throw new ApiError("The end date must be in the future", STATUS_CODES.BAD_REQUEST);
      }
      if (body.planId) await ensurePlan(tx, body.planId);
      await tx.betaCohort.update({
        where: { id },
        data: {
          ...(body.name !== undefined && { name: body.name }),
          ...(body.planId !== undefined && { planId: body.planId }),
          ...(body.accessEndsAt !== undefined && { accessEndsAt: body.accessEndsAt }),
          ...(body.maxMembers !== undefined && { maxMembers: body.maxMembers }),
        },
      });
      if (body.accessEndsAt !== undefined || body.planId !== undefined) {
        await tx.entitlement.updateMany({
          where: { betaCohortId: id, status: "active" },
          data: {
            ...(body.accessEndsAt !== undefined && { endsAt: body.accessEndsAt }),
            ...(body.planId !== undefined && { planId: body.planId }),
          },
        });
      }
      await recordAudit(tx, {
        actorUserId,
        action: "beta_cohort.update",
        entityType: "beta_cohort",
        entityId: id,
        metadata: { fields: Object.keys(body) },
      });
      return refreshCohort(tx, id);
    }),

  /** Deleting a cohort ends its members' beta access cleanly and kills the plan access. */
  deleteCohort: (id: string, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.betaCohort.findUnique({ where: { id }, select: { id: true } });
      if (!before) throw cohortNotFound();
      const ended = await tx.entitlement.updateMany({
        where: { betaCohortId: id, status: "active" },
        data: { status: "expired" },
      });
      await tx.betaCohort.delete({ where: { id } });
      await recordAudit(tx, {
        actorUserId,
        action: "beta_cohort.delete",
        entityType: "beta_cohort",
        entityId: id,
        metadata: { endedEntitlements: ended.count },
      });
      return null;
    }),

  async members(cohortId: string) {
    const cohort = await prisma.betaCohort.findUnique({
      where: { id: cohortId },
      select: { id: true },
    });
    if (!cohort) throw cohortNotFound();
    return prisma.entitlement.findMany({
      where: { betaCohortId: cohortId },
      select: memberFields,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    });
  },

  async addMember(cohortId: string, body: AddBetaMemberBody, actorUserId: string) {
    const result = await prisma.$transaction(async (tx) => {
      const cohort = await tx.betaCohort.findUnique({
        where: { id: cohortId },
        select: {
          id: true,
          name: true,
          planId: true,
          accessEndsAt: true,
          maxMembers: true,
        },
      });
      if (!cohort) throw cohortNotFound();
      const now = new Date();
      if (cohort.accessEndsAt <= now) {
        throw new ApiError("This beta cohort has ended", STATUS_CODES.BAD_REQUEST);
      }
      const user = await tx.user.findFirst({
        where: { email: body.email },
        select: { id: true, email: true, displayName: true },
      });
      if (!user) {
        throw new ApiError("We could not find an account with that email", STATUS_CODES.NOT_FOUND);
      }
      const existing = await tx.entitlement.findFirst({
        where: { betaCohortId: cohortId, userId: user.id, status: "active" },
        select: { id: true },
      });
      if (existing) {
        throw new ApiError("This person is already in the cohort", STATUS_CODES.CONFLICT);
      }
      if (cohort.maxMembers !== null) {
        const seats = await activeMemberCount(tx, cohortId);
        if (seats >= cohort.maxMembers) {
          throw new ApiError("This beta cohort is full", STATUS_CODES.CONFLICT);
        }
      }
      const member = await tx.entitlement.create({
        data: {
          userId: user.id,
          planId: cohort.planId,
          source: "beta_cohort",
          betaCohortId: cohortId,
          startsAt: now,
          endsAt: cohort.accessEndsAt,
          grantedBy: actorUserId,
        },
        select: memberFields,
      });
      await recordAudit(tx, {
        actorUserId,
        action: "beta_cohort.member_add",
        entityType: "beta_cohort",
        entityId: cohortId,
        metadata: { userId: user.id },
      });
      return { member, email: user.email, cohortName: cohort.name, accessEndsAt: cohort.accessEndsAt };
    });
    await sendMail(
      betaCohortWelcomeMail(result.email, result.cohortName, result.accessEndsAt),
    );
    return result.member;
  },

  removeMember: (cohortId: string, userId: string, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const entitlement = await tx.entitlement.findFirst({
        where: { betaCohortId: cohortId, userId, status: "active" },
        select: { id: true },
      });
      if (!entitlement) {
        throw new ApiError("This person is not an active member", STATUS_CODES.NOT_FOUND);
      }
      await tx.entitlement.update({
        where: { id: entitlement.id },
        data: { status: "revoked", revokedAt: new Date() },
      });
      await recordAudit(tx, {
        actorUserId,
        action: "beta_cohort.member_remove",
        entityType: "beta_cohort",
        entityId: cohortId,
        metadata: { userId },
      });
      return null;
    }),

  async listFeedback(query: AdminFeedbackQuery) {
    const where: Prisma.BetaFeedbackWhereInput = {
      ...(query.kind && { kind: query.kind }),
      ...(query.cohortId && { cohortId: query.cohortId }),
    };
    const [items, total] = await Promise.all([
      prisma.betaFeedback.findMany({
        where,
        select: {
          id: true,
          kind: true,
          message: true,
          createdAt: true,
          cohort: { select: { id: true, name: true } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        ...toSkipTake(query),
      }),
      prisma.betaFeedback.count({ where }),
    ]);
    return paginated(items, total, query);
  },

  listSurveys: () =>
    prisma.betaSurvey.findMany({
      select: surveyFields,
      orderBy: { createdAt: "desc" },
    }),

  createSurvey: (body: CreateSurveyBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const survey = await tx.betaSurvey.create({
        data: {
          title: body.title,
          description: body.description ?? null,
          questions: body.questions,
          isActive: body.isActive,
          closesAt: body.closesAt ?? null,
        },
        select: surveyFields,
      });
      await recordAudit(tx, {
        actorUserId,
        action: "beta_survey.create",
        entityType: "beta_survey",
        entityId: survey.id,
      });
      return survey;
    }),

  updateSurvey: (id: string, body: UpdateSurveyBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.betaSurvey.findUnique({ where: { id }, select: { id: true } });
      if (!before) {
        throw new ApiError("We could not find that survey", STATUS_CODES.NOT_FOUND);
      }
      const survey = await tx.betaSurvey.update({
        where: { id },
        data: {
          ...(body.title !== undefined && { title: body.title }),
          ...(body.description !== undefined && { description: body.description }),
          ...(body.questions !== undefined && { questions: body.questions }),
          ...(body.isActive !== undefined && { isActive: body.isActive }),
          ...(body.closesAt !== undefined && { closesAt: body.closesAt }),
        },
        select: surveyFields,
      });
      await recordAudit(tx, {
        actorUserId,
        action: "beta_survey.update",
        entityType: "beta_survey",
        entityId: id,
      });
      return survey;
    }),

  deleteSurvey: (id: string, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.betaSurvey.findUnique({ where: { id }, select: { id: true } });
      if (!before) {
        throw new ApiError("We could not find that survey", STATUS_CODES.NOT_FOUND);
      }
      await tx.betaSurvey.delete({ where: { id } });
      await recordAudit(tx, {
        actorUserId,
        action: "beta_survey.delete",
        entityType: "beta_survey",
        entityId: id,
      });
      return null;
    }),

  /** Aggregate counts only. No person's answers are returned. */
  async surveyResults(id: string) {
    const survey = await prisma.betaSurvey.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        questions: true,
        responses: { select: { answers: true } },
      },
    });
    if (!survey) {
      throw new ApiError("We could not find that survey", STATUS_CODES.NOT_FOUND);
    }
    const questions = parseSurveyQuestions(survey.questions);
    return {
      survey: { id: survey.id, title: survey.title, responseCount: survey.responses.length },
      questions: questions.map((question, questionIndex) => ({
        label: question.label,
        options: question.options.map((option) => ({
          option,
          count: survey.responses.filter(({ answers }) => {
            const chosen = Array.isArray(answers) ? answers[questionIndex] : undefined;
            return chosen === option;
          }).length,
        })),
      })),
    };
  },
};
