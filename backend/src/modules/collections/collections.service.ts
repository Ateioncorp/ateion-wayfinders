import { Prisma } from "@/generated/prisma/client.js";
import { recordAudit } from "@/lib/audit.js";
import { prisma } from "@/lib/prisma.js";
import { cardSelect, isPublic, toCard } from "@/modules/resources/resources.cards.js";
import { ApiError } from "@/utils/ApiError.js";
import { slugify } from "@/utils/slug.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import type {
  CreateCuratedCollectionBody,
  SetCollectionItemsBody,
  UpdateCuratedCollectionBody,
} from "./collections.validators.js";

const curated = { collectionType: "curated" } satisfies Prisma.CollectionWhereInput;
const notFound = () => new ApiError("We could not find that collection", STATUS_CODES.NOT_FOUND);

const adminListItem = {
  id: true,
  slug: true,
  title: true,
  description: true,
  isFeatured: true,
  featuredRank: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { collectionItems: true } },
} as const;

const adminDetail = async (tx: Prisma.TransactionClient | typeof prisma, id: string) => {
  const row = await tx.collection.findFirst({
    where: { id, ...curated },
    select: {
      ...adminListItem,
      collectionItems: {
        orderBy: [{ position: "asc" }, { addedAt: "asc" }],
        select: {
          position: true,
          note: true,
          resource: { select: { id: true, title: true, slug: true, workflowStatus: true } },
        },
      },
    },
  });
  if (!row) throw notFound();
  const { collectionItems, ...collection } = row;
  return { ...collection, items: collectionItems };
};

const assertResources = async (tx: Prisma.TransactionClient, ids: string[]) => {
  if (ids.length === 0) return;
  const found = await tx.resource.count({ where: { id: { in: ids } } });
  if (found !== ids.length) throw new ApiError("Choose resources from the library", STATUS_CODES.BAD_REQUEST);
};

export const collectionsService = {
  async publicList() {
    const rows = await prisma.collection.findMany({
      where: { ...curated, isFeatured: true },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        featuredRank: true,
        updatedAt: true,
        _count: { select: { collectionItems: { where: { resource: isPublic } } } },
      },
      orderBy: [{ featuredRank: "asc" }, { title: "asc" }],
    });
    return rows.map(({ id, slug, title, description, featuredRank, updatedAt, _count }) => ({
      id,
      slug,
      title,
      description,
      featuredRank,
      updatedAt,
      resourceCount: _count.collectionItems,
    }));
  },

  async publicGet(slug: string) {
    const row = await prisma.collection.findFirst({
      where: { slug, ...curated },
      select: {
        slug: true,
        title: true,
        description: true,
        updatedAt: true,
        collectionItems: {
          where: { resource: isPublic },
          orderBy: [{ position: "asc" }, { addedAt: "asc" }],
          select: { resource: { select: cardSelect } },
        },
      },
    });
    if (!row) throw notFound();
    return {
      slug: row.slug,
      title: row.title,
      description: row.description,
      updatedAt: row.updatedAt,
      items: row.collectionItems.map(({ resource }) => toCard(resource)),
    };
  },

  adminList: () =>
    prisma.collection.findMany({
      where: curated,
      select: adminListItem,
      orderBy: [{ isFeatured: "desc" }, { featuredRank: "asc" }, { updatedAt: "desc" }],
    }),

  adminGet: (id: string) => adminDetail(prisma, id),

  create: (body: CreateCuratedCollectionBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const slug = body.slug ?? slugify(body.title).slice(0, 220);
      if (!slug) throw new ApiError("Use a title with letters", STATUS_CODES.BAD_REQUEST);
      const collection = await tx.collection.create({
        data: {
          ownerUserId: actorUserId,
          collectionType: "curated",
          title: body.title,
          slug,
          description: body.description ?? null,
          isFeatured: body.isFeatured,
          featuredRank: body.featuredRank,
        },
        select: adminListItem,
      });
      await recordAudit(tx, {
        actorUserId,
        action: "collection.create",
        entityType: "collection",
        entityId: collection.id,
      });
      return collection;
    }),

  update: (id: string, body: UpdateCuratedCollectionBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.collection.findFirst({ where: { id, ...curated }, select: { id: true } });
      if (!before) throw notFound();
      const collection = await tx.collection.update({
        where: { id },
        data: body,
        select: adminListItem,
      });
      await recordAudit(tx, {
        actorUserId,
        action: "collection.update",
        entityType: "collection",
        entityId: id,
      });
      return collection;
    }),

  remove: (id: string, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.collection.findFirst({
        where: { id, ...curated },
        select: { id: true, slug: true },
      });
      if (!before) throw notFound();
      if (before.slug === "handpicked") {
        throw new ApiError("Handpicked is managed from resources", STATUS_CODES.BAD_REQUEST);
      }
      await tx.collection.delete({ where: { id } });
      await recordAudit(tx, {
        actorUserId,
        action: "collection.delete",
        entityType: "collection",
        entityId: id,
      });
      return null;
    }),

  setItems: (id: string, body: SetCollectionItemsBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.collection.findFirst({ where: { id, ...curated }, select: { id: true } });
      if (!before) throw notFound();
      const resourceIds = [...new Set(body.resourceIds)];
      await assertResources(tx, resourceIds);
      await tx.collectionItem.deleteMany({ where: { collectionId: id } });
      if (resourceIds.length > 0) {
        await tx.collectionItem.createMany({
          data: resourceIds.map((resourceId, position) => ({ collectionId: id, resourceId, position })),
        });
      }
      await tx.collection.update({ where: { id }, data: { updatedAt: new Date() } });
      await recordAudit(tx, {
        actorUserId,
        action: "collection.items",
        entityType: "collection",
        entityId: id,
        metadata: { count: resourceIds.length },
      });
      return adminDetail(tx, id);
    }),
};
