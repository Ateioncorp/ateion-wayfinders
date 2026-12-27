import { recordAudit } from "@/lib/audit.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { slugify } from "@/utils/slug.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import type { CreateQualityLabelBody, UpdateQualityLabelBody } from "./quality.validators.js";

const fields = {
  id: true,
  name: true,
  slug: true,
  description: true,
  isActive: true,
  createdAt: true,
  _count: { select: { resources: true } },
} as const;

export const qualityLabelService = {
  list: () => prisma.qualityLabel.findMany({ select: fields, orderBy: { name: "asc" } }),

  create: (body: CreateQualityLabelBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const slug = slugify(body.name).slice(0, 140);
      if (!slug) throw new ApiError("Use a name with letters", STATUS_CODES.BAD_REQUEST);
      const label = await tx.qualityLabel.create({
        data: { name: body.name, slug, description: body.description ?? null },
        select: fields,
      });
      await recordAudit(tx, {
        actorUserId,
        action: "quality_label.create",
        entityType: "quality_label",
        entityId: label.id,
      });
      return label;
    }),

  update: (id: string, body: UpdateQualityLabelBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const label = await tx.qualityLabel.update({ where: { id }, data: body, select: fields });
      await recordAudit(tx, {
        actorUserId,
        action: "quality_label.update",
        entityType: "quality_label",
        entityId: id,
        metadata: { isActive: label.isActive },
      });
      return label;
    }),

  remove: (id: string, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      await tx.qualityLabel.delete({ where: { id } });
      await recordAudit(tx, {
        actorUserId,
        action: "quality_label.delete",
        entityType: "quality_label",
        entityId: id,
      });
      return null;
    }),
};
