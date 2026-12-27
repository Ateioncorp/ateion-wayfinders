import { Prisma, type ProgressStatus } from "@/generated/prisma/client.js";
import { recordAudit } from "@/lib/audit.js";
import { prisma } from "@/lib/prisma.js";
import { cardSelect, isPublic, toCard } from "@/modules/resources/resources.cards.js";
import { ApiError } from "@/utils/ApiError.js";
import { slugify } from "@/utils/slug.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import type {
  CreatePathwayBody,
  PathwayStagesBody,
  UpdatePathwayBody,
} from "./pathways.validators.js";

type Tx = Prisma.TransactionClient;
const notFound = () => new ApiError("We could not find that pathway", STATUS_CODES.NOT_FOUND);

const adminListItem = {
  id: true,
  title: true,
  slug: true,
  description: true,
  difficulty: true,
  workflowStatus: true,
  createdBy: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true, slug: true } },
  _count: { select: { pathwayStages: true, pathwayEnrollments: true } },
} as const;

const adminDetail = async (tx: Tx | typeof prisma, id: string) => {
  const row = await tx.pathway.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      difficulty: true,
      workflowStatus: true,
      createdBy: true,
      createdAt: true,
      updatedAt: true,
      category: { select: { id: true, name: true, slug: true } },
      pathwayStages: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          position: true,
          title: true,
          description: true,
          pathwayItems: {
            orderBy: { position: "asc" },
            select: {
              resourceId: true,
              isOptional: true,
              position: true,
              resource: { select: { id: true, title: true, slug: true, workflowStatus: true } },
            },
          },
        },
      },
    },
  });
  if (!row) throw notFound();
  return {
    ...row,
    stages: row.pathwayStages.map(({ pathwayItems, ...stage }) => ({
      ...stage,
      items: pathwayItems,
    })),
  };
};

const uniqueSlug = async (tx: Tx, title: string) => {
  const base = slugify(title).slice(0, 200).replace(/-+$/, "") || "pathway";
  const taken = await tx.pathway.findMany({
    where: { slug: { startsWith: base } },
    select: { slug: true },
  });
  const slugs = new Set(taken.map(({ slug }) => slug));
  if (!slugs.has(base)) return base;
  let number = 2;
  while (slugs.has(`${base}-${number}`)) number++;
  return `${base}-${number}`;
};

const computeProgress = async (
  tx: Tx | typeof prisma,
  userId: string | null,
  where: Prisma.PathwayWhereInput,
) => {
  const pathway = await tx.pathway.findFirst({
    where: { ...where, workflowStatus: "published" },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      difficulty: true,
      category: { select: { id: true, name: true, slug: true } },
      pathwayStages: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          position: true,
          title: true,
          description: true,
          pathwayItems: {
            where: { resource: isPublic },
            orderBy: { position: "asc" },
            select: { resourceId: true, isOptional: true, resource: { select: cardSelect } },
          },
        },
      },
    },
  });
  if (!pathway) throw notFound();
  const enrollment = userId
    ? await tx.pathwayEnrollment.findFirst({
        where: { userId, pathwayId: pathway.id },
        select: { startedAt: true, completedAt: true },
      })
    : null;
  const resourceIds = pathway.pathwayStages.flatMap((stage) =>
    stage.pathwayItems.map(({ resourceId }) => resourceId),
  );
  const rows =
    userId && resourceIds.length > 0
      ? await tx.userResource.findMany({
          where: { userId, resourceId: { in: resourceIds } },
          select: { resourceId: true, status: true },
        })
      : [];
  const statuses = new Map(rows.map(({ resourceId, status }) => [resourceId, status]));
  let requiredTotal = 0;
  let requiredCompleted = 0;
  let totalCompleted = 0;
  let totalItems = 0;
  const stages = pathway.pathwayStages.map((stage) => ({
    id: stage.id,
    position: stage.position,
    title: stage.title,
    description: stage.description,
    items: stage.pathwayItems.map(({ resource, isOptional }) => {
      const status: ProgressStatus = statuses.get(resource.id) ?? "not_started";
      const completed = status === "completed";
      totalItems++;
      if (completed) totalCompleted++;
      if (!isOptional) {
        requiredTotal++;
        if (completed) requiredCompleted++;
      }
      return {
        resource: toCard(resource),
        isOptional,
        status,
        completed,
      };
    }),
  }));
  const complete = requiredTotal > 0 && requiredCompleted === requiredTotal;
  let completedAt = enrollment?.completedAt ?? null;
  if (userId && enrollment && complete && !completedAt) {
    completedAt = new Date();
    await tx.pathwayEnrollment.update({
      where: { userId_pathwayId: { userId, pathwayId: pathway.id } },
      data: { completedAt },
    });
  }
  return {
    pathway: {
      id: pathway.id,
      slug: pathway.slug,
      title: pathway.title,
      description: pathway.description,
      difficulty: pathway.difficulty,
      category: pathway.category,
    },
    enrolledAt: enrollment?.startedAt ?? null,
    completedAt,
    progress: {
      totalItems,
      completedItems: totalCompleted,
      requiredItems: requiredTotal,
      completedRequired: requiredCompleted,
      percent: requiredTotal === 0 ? 0 : Math.round((requiredCompleted / requiredTotal) * 100),
      complete,
    },
    stages,
  };
};
export const pathwaysService = {
  async publicList() {
    const rows = await prisma.pathway.findMany({
      where: { workflowStatus: "published" },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        difficulty: true,
        updatedAt: true,
        category: { select: { id: true, name: true, slug: true } },
        pathwayStages: {
          select: {
            _count: { select: { pathwayItems: { where: { resource: isPublic } } } },
          },
        },
      },
      orderBy: [{ updatedAt: "desc" }, { title: "asc" }],
    });
    return rows.map(({ pathwayStages, ...row }) => ({
      ...row,
      stageCount: pathwayStages.length,
      resourceCount: pathwayStages.reduce((sum, stage) => sum + stage._count.pathwayItems, 0),
    }));
  },

  publicGet: (slug: string) => computeProgress(prisma, null, { slug }),

  adminList: () =>
    prisma.pathway.findMany({
      select: adminListItem,
      orderBy: [{ updatedAt: "desc" }, { title: "asc" }],
    }),

  adminGet: (id: string) => adminDetail(prisma, id),

  create: (body: CreatePathwayBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      if (body.categoryId) {
        const category = await tx.category.count({ where: { id: body.categoryId } });
        if (!category) throw new ApiError("Choose a category from the list", STATUS_CODES.BAD_REQUEST);
      }
      const pathway = await tx.pathway.create({
        data: {
          title: body.title,
          slug: await uniqueSlug(tx, body.title),
          description: body.description ?? null,
          categoryId: body.categoryId ?? null,
          difficulty: body.difficulty,
          createdBy: actorUserId,
        },
        select: { id: true, slug: true },
      });
      await recordAudit(tx, {
        actorUserId,
        action: "pathway.create",
        entityType: "pathway",
        entityId: pathway.id,
      });
      return pathway;
    }),

  update: (id: string, body: UpdatePathwayBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.pathway.findUnique({ where: { id }, select: { id: true } });
      if (!before) throw notFound();
      if (body.categoryId) {
        const category = await tx.category.count({ where: { id: body.categoryId } });
        if (!category) throw new ApiError("Choose a category from the list", STATUS_CODES.BAD_REQUEST);
      }
      await tx.pathway.update({
        where: { id },
        data: {
          ...(body.title !== undefined && { title: body.title }),
          ...(body.description !== undefined && { description: body.description }),
          ...(body.categoryId !== undefined && { categoryId: body.categoryId }),
          ...(body.difficulty !== undefined && { difficulty: body.difficulty }),
        },
      });
      await recordAudit(tx, {
        actorUserId,
        action: "pathway.update",
        entityType: "pathway",
        entityId: id,
      });
      return adminDetail(tx, id);
    }),

  remove: (id: string, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.pathway.findUnique({ where: { id }, select: { id: true } });
      if (!before) throw notFound();
      await tx.pathway.delete({ where: { id } });
      await recordAudit(tx, {
        actorUserId,
        action: "pathway.delete",
        entityType: "pathway",
        entityId: id,
      });
      return null;
    }),

  setStages: (id: string, body: PathwayStagesBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.pathway.findUnique({ where: { id }, select: { id: true } });
      if (!before) throw notFound();
      const resourceIds = [
        ...new Set(body.stages.flatMap(({ items }) => items.map(({ resourceId }) => resourceId))),
      ];
      if (resourceIds.length > 0) {
        const found = await tx.resource.count({ where: { id: { in: resourceIds } } });
        if (found !== resourceIds.length) {
          throw new ApiError("Choose resources from the library", STATUS_CODES.BAD_REQUEST);
        }
      }
      await tx.pathwayStage.deleteMany({ where: { pathwayId: id } });
      for (const [position, stage] of body.stages.entries()) {
        const created = await tx.pathwayStage.create({
          data: {
            pathwayId: id,
            position,
            title: stage.title,
            description: stage.description ?? null,
          },
          select: { id: true },
        });
        if (stage.items.length > 0) {
          await tx.pathwayItem.createMany({
            data: stage.items.map(({ resourceId, isOptional }, itemPosition) => ({
              stageId: created.id,
              resourceId,
              position: itemPosition,
              isOptional,
            })),
          });
        }
      }
      await tx.pathway.update({ where: { id }, data: { updatedAt: new Date() } });
      await recordAudit(tx, {
        actorUserId,
        action: "pathway.stages",
        entityType: "pathway",
        entityId: id,
        metadata: { stages: body.stages.length },
      });
      return adminDetail(tx, id);
    }),

  setStatus: (id: string, workflowStatus: "draft" | "published" | "archived", actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.pathway.findUnique({ where: { id }, select: { id: true } });
      if (!before) throw notFound();
      if (workflowStatus === "published") {
        const liveItems = await tx.pathwayItem.count({
          where: { stage: { pathwayId: id }, resource: isPublic },
        });
        if (liveItems === 0) {
          throw new ApiError(
            "Add at least one published resource before publishing a pathway",
            STATUS_CODES.BAD_REQUEST,
          );
        }
      }
      await tx.pathway.update({ where: { id }, data: { workflowStatus } });
      await recordAudit(tx, {
        actorUserId,
        action: "pathway.status",
        entityType: "pathway",
        entityId: id,
        metadata: { workflowStatus },
      });
      return adminDetail(tx, id);
    }),

  /** Public progress for a signed-in person; no other person's progress is ever read. */
  progressForUser: (userId: string, slug: string) =>
    prisma.pathway
      .findFirst({ where: { slug, workflowStatus: "published" }, select: { id: true } })
      .then((pathway) => {
        if (!pathway) throw notFound();
        return computeProgress(prisma, userId, { id: pathway.id });
      }),

  start: (userId: string, slug: string) =>
    prisma.$transaction(async (tx) => {
      const pathway = await tx.pathway.findFirst({
        where: { slug, workflowStatus: "published" },
        select: { id: true },
      });
      if (!pathway) throw notFound();
      await tx.pathwayEnrollment.upsert({
        where: { userId_pathwayId: { userId, pathwayId: pathway.id } },
        create: { userId, pathwayId: pathway.id },
        update: {},
      });
      return computeProgress(tx, userId, { id: pathway.id });
    }),

  async mine(userId: string) {
    const rows = await prisma.pathwayEnrollment.findMany({
      where: { userId, pathway: { workflowStatus: "published" } },
      orderBy: { startedAt: "desc" },
      select: {
        startedAt: true,
        completedAt: true,
        pathway: {
          select: {
            slug: true,
            title: true,
            description: true,
            difficulty: true,
            category: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });
    return rows.map(({ startedAt, completedAt, pathway }) => ({
      startedAt,
      completedAt,
      ...pathway,
    }));
  },
};
