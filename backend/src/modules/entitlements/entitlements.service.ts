import type { Prisma } from "@/generated/prisma/client.js";
import { recordAudit } from "@/lib/audit.js";
import { entitlementGrantedMail } from "@/lib/emailTemplates.js";
import { sendMail } from "@/lib/mailer.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { paginated, toSkipTake } from "@/utils/pagination.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import type {
  AdminEntitlementListQuery,
  GrantEntitlementBody,
} from "./entitlements.validators.js";

const listSelect = {
  id: true,
  status: true,
  source: true,
  startsAt: true,
  endsAt: true,
  revokedAt: true,
  createdAt: true,
  user: { select: { id: true, email: true, displayName: true } },
  plan: { select: { id: true, code: true, name: true } },
} satisfies Prisma.EntitlementSelect;

const activeNow = (now = new Date()) =>
  ({
    status: "active",
    startsAt: { lte: now },
    OR: [{ endsAt: null }, { endsAt: { gt: now } }],
  }) satisfies Prisma.EntitlementWhereInput;

const notFound = () => new ApiError("We could not find that entitlement", STATUS_CODES.NOT_FOUND);

export const entitlementService = {
  async list(query: AdminEntitlementListQuery) {
    const where: Prisma.EntitlementWhereInput = {
      ...(query.status && { status: query.status }),
      ...(query.source && { source: query.source }),
      ...(query.planId && { planId: query.planId }),
      ...(query.search && {
        user: {
          is: {
            OR: [
              { email: { contains: query.search, mode: "insensitive" } },
              { displayName: { contains: query.search, mode: "insensitive" } },
            ],
          },
        },
      }),
    };
    const [items, total] = await Promise.all([
      prisma.entitlement.findMany({
        where,
        select: listSelect,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        ...toSkipTake(query),
      }),
      prisma.entitlement.count({ where }),
    ]);
    return paginated(items, total, query);
  },

  async grant(body: GrantEntitlementBody, actorUserId: string) {
    const now = new Date();
    if (body.endsAt && body.endsAt <= now) {
      throw new ApiError("The end date must be in the future", STATUS_CODES.BAD_REQUEST);
    }
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findFirst({
        where: { email: body.email },
        select: { id: true, email: true, displayName: true },
      });
      if (!user) {
        throw new ApiError("We could not find an account with that email", STATUS_CODES.NOT_FOUND);
      }
      const plan = await tx.plan.findUnique({
        where: { id: body.planId },
        select: { id: true, name: true, isActive: true },
      });
      if (!plan) throw new ApiError("Choose a plan from the list", STATUS_CODES.NOT_FOUND);
      if (!plan.isActive) {
        throw new ApiError("That plan is switched off", STATUS_CODES.BAD_REQUEST);
      }
      const existing = await tx.entitlement.findFirst({
        where: { ...activeNow(now), userId: user.id, planId: plan.id },
        select: { id: true },
      });
      if (existing) {
        throw new ApiError(
          "That account already has this plan",
          STATUS_CODES.CONFLICT,
        );
      }
      const entitlement = await tx.entitlement.create({
        data: {
          userId: user.id,
          planId: plan.id,
          source: "admin_grant",
          startsAt: now,
          endsAt: body.endsAt ?? null,
          grantedBy: actorUserId,
        },
        select: listSelect,
      });
      await recordAudit(tx, {
        actorUserId,
        action: "entitlement.grant",
        entityType: "entitlement",
        entityId: entitlement.id,
        metadata: { userId: user.id, planId: plan.id },
      });
      return { entitlement, user, plan };
    });
    await sendMail(
      entitlementGrantedMail(result.user.email, result.plan.name, result.entitlement.endsAt),
    );
    return result.entitlement;
  },

  revoke: (id: string, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.entitlement.findUnique({
        where: { id },
        select: { id: true, status: true, userId: true, planId: true },
      });
      if (!before) throw notFound();
      const entitlement = await tx.entitlement.update({
        where: { id },
        data: {
          status: "revoked",
          revokedAt: before.status === "revoked" ? undefined : new Date(),
        },
        select: listSelect,
      });
      await recordAudit(tx, {
        actorUserId,
        action: "entitlement.revoke",
        entityType: "entitlement",
        entityId: id,
        metadata: { userId: before.userId, planId: before.planId },
      });
      return entitlement;
    }),

  async me(userId: string) {
    const now = new Date();
    const rows = await prisma.entitlement.findMany({
      where: { ...activeNow(now), userId },
      select: {
        source: true,
        startsAt: true,
        endsAt: true,
        plan: { select: { code: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return { premium: rows.length > 0, entitlements: rows };
  },
};
