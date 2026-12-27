import { Prisma } from "@/generated/prisma/client.js";
import { recordAudit } from "@/lib/audit.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import type { CreatePlanBody, UpdatePlanBody } from "./plans.validators.js";

const fields = {
  id: true,
  code: true,
  name: true,
  description: true,
  pricePaise: true,
  currency: true,
  billingInterval: true,
  features: true,
  isPublic: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { entitlements: true, waitlistEntries: true, betaCohorts: true } },
} as const;

const notFound = () => new ApiError("We could not find that plan", STATUS_CODES.NOT_FOUND);

const featureValue = (features: CreatePlanBody["features"]) =>
  features === null ? Prisma.JsonNull : (features as Prisma.InputJsonValue | undefined);

export const plansService = {
  list: () =>
    prisma.plan.findMany({
      select: fields,
      orderBy: [{ isActive: "desc" }, { pricePaise: "asc" }, { name: "asc" }],
    }),

  create: (body: CreatePlanBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const features = featureValue(body.features);
      try {
        const plan = await tx.plan.create({
          data: {
            code: body.code,
            name: body.name,
            description: body.description ?? null,
            pricePaise: body.pricePaise,
            currency: body.currency,
            billingInterval: body.billingInterval,
            ...(features !== undefined && { features }),
            isPublic: body.isPublic,
            isActive: body.isActive,
          },
          select: fields,
        });
        await recordAudit(tx, {
          actorUserId,
          action: "plan.create",
          entityType: "plan",
          entityId: plan.id,
          metadata: { code: plan.code },
        });
        return plan;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          throw new ApiError("That plan code is already used", STATUS_CODES.CONFLICT);
        }
        throw error;
      }
    }),

  update: (id: string, body: UpdatePlanBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.plan.findUnique({ where: { id }, select: { id: true } });
      if (!before) throw notFound();
      const { features, ...rest } = body;
      const plan = await tx.plan.update({
        where: { id },
        data: {
          ...rest,
          ...(features !== undefined && { features: featureValue(features) }),
        },
        select: fields,
      });
      await recordAudit(tx, {
        actorUserId,
        action: "plan.update",
        entityType: "plan",
        entityId: id,
        metadata: { fields: Object.keys(body) },
      });
      return plan;
    }),
};
