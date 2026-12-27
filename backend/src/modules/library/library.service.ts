import type { Prisma } from "@/generated/prisma/client.js";
import { prisma } from "@/lib/prisma.js";
import { cardSelect, isPublic, toCard } from "@/modules/resources/resources.cards.js";
import { ApiError } from "@/utils/ApiError.js";
import { paginated, toSkipTake } from "@/utils/pagination.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import type {
  CreateCollectionBody,
  CreateGoalBody,
  GoalListQuery,
  LibraryListQuery,
  ResourceProgressBody,
  UpdateCollectionBody,
  UpdateGoalBody,
} from "./library.validators.js";

export const MAX_COLLECTIONS = 100;
export const MAX_COLLECTION_ITEMS = 500;

/** Every collection query starts here, so nobody can reach another person's. */
const own = (userId: string) =>
  ({ ownerUserId: userId, collectionType: "personal" }) satisfies Prisma.CollectionWhereInput;

const notFound = (what: string) =>
  new ApiError(`We could not find that ${what}`, STATUS_CODES.NOT_FOUND);

const requirePublic = async (resourceId: string) => {
  const found = await prisma.resource.count({ where: { id: resourceId, ...isPublic } });
  if (!found) throw notFound("resource");
};

const requireOwn = async (id: string, userId: string) => {
  const collection = await prisma.collection.findFirst({
    where: { id, ...own(userId) },
    select: { id: true, _count: { select: { collectionItems: true } } },
  });
  if (!collection) throw notFound("collection");
  return collection;
};

const listRows = async (
  where: Prisma.UserResourceWhereInput,
  orderBy: Prisma.UserResourceOrderByWithRelationInput,
  query: LibraryListQuery,
) => {
  const [rows, total] = await Promise.all([
    prisma.userResource.findMany({
      where,
      orderBy,
      select: { resource: { select: cardSelect } },
      ...toSkipTake(query),
    }),
    prisma.userResource.count({ where }),
  ]);
  return paginated(
    rows.map(({ resource }) => toCard(resource)),
    total,
    query,
  );
};

const collectionFields = { id: true, title: true, description: true, updatedAt: true } as const;

export const libraryService = {
  saved: (userId: string, query: LibraryListQuery) =>
    listRows({ userId, isSaved: true, resource: isPublic }, { savedAt: "desc" }, query),

  recent: (userId: string, query: LibraryListQuery) =>
    listRows(
      { userId, lastViewedAt: { not: null }, resource: isPublic },
      { lastViewedAt: "desc" },
      query,
    ),

  /** For the Save buttons in a list. */
  async savedIds(userId: string) {
    const rows = await prisma.userResource.findMany({
      where: { userId, isSaved: true },
      select: { resourceId: true },
      orderBy: { savedAt: "desc" },
      take: 5000,
    });
    return rows.map(({ resourceId }) => resourceId);
  },

  async save(userId: string, resourceId: string) {
    await requirePublic(resourceId);
    const saved = { isSaved: true, savedAt: new Date() };
    await prisma.userResource.upsert({
      where: { userId_resourceId: { userId, resourceId } },
      create: { userId, resourceId, ...saved },
      update: saved,
    });
  },

  async unsave(userId: string, resourceId: string) {
    await prisma.userResource.updateMany({
      where: { userId, resourceId },
      data: { isSaved: false, savedAt: null },
    });
  },

  async recordView(userId: string, resourceId: string) {
    await requirePublic(resourceId);
    const lastViewedAt = new Date();
    await prisma.userResource.upsert({
      where: { userId_resourceId: { userId, resourceId } },
      create: { userId, resourceId, lastViewedAt },
      update: { lastViewedAt },
    });
  },

  async clearHistory(userId: string) {
    await prisma.userResource.updateMany({ where: { userId }, data: { lastViewedAt: null } });
  },

  /** `resourceIds` lets the "add to collection" menu show where a resource already is. */
  async collections(userId: string) {
    const rows = await prisma.collection.findMany({
      where: own(userId),
      select: {
        ...collectionFields,
        collectionItems: { where: { resource: isPublic }, select: { resourceId: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return rows.map(({ collectionItems, ...collection }) => ({
      ...collection,
      resourceIds: collectionItems.map(({ resourceId }) => resourceId),
    }));
  },

  async collection(id: string, userId: string) {
    const row = await prisma.collection.findFirst({
      where: { id, ...own(userId) },
      select: {
        ...collectionFields,
        collectionItems: {
          where: { resource: isPublic },
          select: { resource: { select: cardSelect } },
          orderBy: { addedAt: "desc" },
        },
      },
    });
    if (!row) throw notFound("collection");
    const { collectionItems, ...collection } = row;
    return { ...collection, items: collectionItems.map(({ resource }) => toCard(resource)) };
  },

  async createCollection(userId: string, body: CreateCollectionBody) {
    if ((await prisma.collection.count({ where: own(userId) })) >= MAX_COLLECTIONS) {
      throw new ApiError(
        `You can have up to ${MAX_COLLECTIONS} collections`,
        STATUS_CODES.BAD_REQUEST,
      );
    }
    return prisma.collection.create({
      data: { ...body, ...own(userId) },
      select: collectionFields,
    });
  },

  async updateCollection(id: string, userId: string, body: UpdateCollectionBody) {
    await requireOwn(id, userId);
    return prisma.collection.update({ where: { id }, data: body, select: collectionFields });
  },

  async deleteCollection(id: string, userId: string) {
    await requireOwn(id, userId);
    await prisma.collection.delete({ where: { id } });
  },

  async addItem(id: string, userId: string, resourceId: string) {
    const { _count } = await requireOwn(id, userId);
    await requirePublic(resourceId);
    if (_count.collectionItems >= MAX_COLLECTION_ITEMS) {
      throw new ApiError("This collection is full. Start a new one.", STATUS_CODES.BAD_REQUEST);
    }
    await prisma.$transaction([
      prisma.collectionItem.upsert({
        where: { collectionId_resourceId: { collectionId: id, resourceId } },
        create: { collectionId: id, resourceId },
        update: {},
      }),
      prisma.collection.update({ where: { id }, data: { updatedAt: new Date() } }),
    ]);
  },

  async removeItem(id: string, userId: string, resourceId: string) {
    await requireOwn(id, userId);
    await prisma.collectionItem.deleteMany({ where: { collectionId: id, resourceId } });
  },

  /** Progress, notes and history: one row per person and resource, always scoped by userId. */
  async setProgress(userId: string, resourceId: string, body: ResourceProgressBody) {
    await requirePublic(resourceId);
    const now = new Date();
    const create = {
      userId,
      resourceId,
      status: body.status ?? ("not_started" as const),
      note: body.note ?? null,
      completedAt: body.status === "completed" ? now : null,
    };
    const update = {
      ...(body.status !== undefined && {
        status: body.status,
        completedAt: body.status === "completed" ? now : null,
      }),
      ...(body.note !== undefined && { note: body.note }),
    };
    return prisma.userResource.upsert({
      where: { userId_resourceId: { userId, resourceId } },
      create,
      update,
      select: { resourceId: true, status: true, note: true, completedAt: true, updatedAt: true },
    });
  },

  async progress(userId: string, query: LibraryListQuery) {
    const where: Prisma.UserResourceWhereInput = {
      userId,
      status: { in: ["in_progress", "completed"] },
      resource: isPublic,
    };
    const [rows, total] = await Promise.all([
      prisma.userResource.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        select: {
          status: true,
          completedAt: true,
          note: true,
          updatedAt: true,
          resource: { select: cardSelect },
        },
        ...toSkipTake(query),
      }),
      prisma.userResource.count({ where }),
    ]);
    const items = rows.map(({ resource, ...progress }) => ({
      resource: toCard(resource),
      ...progress,
    }));
    return paginated(items, total, query);
  },

  async notes(userId: string, query: LibraryListQuery) {
    const where: Prisma.UserResourceWhereInput = {
      userId,
      note: { not: null },
      resource: isPublic,
    };
    const [rows, total] = await Promise.all([
      prisma.userResource.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        select: {
          status: true,
          note: true,
          updatedAt: true,
          resource: { select: cardSelect },
        },
        ...toSkipTake(query),
      }),
      prisma.userResource.count({ where }),
    ]);
    const items = rows.map(({ resource, ...note }) => ({ resource: toCard(resource), ...note }));
    return paginated(items, total, query);
  },

  history: (userId: string, query: LibraryListQuery) =>
    listRows({ userId, lastViewedAt: { not: null }, resource: isPublic }, { lastViewedAt: "desc" }, query),

  // ---- Learning goals: only the owner can read or change them.
  goals: (userId: string, query: GoalListQuery) =>
    prisma.learningGoal.findMany({
      where: { userId, ...(query.status && { status: query.status }) },
      select: {
        id: true,
        title: true,
        description: true,
        targetDate: true,
        status: true,
        achievedAt: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),

  createGoal: (userId: string, body: CreateGoalBody) =>
    prisma.learningGoal.create({
      data: {
        userId,
        title: body.title,
        description: body.description ?? null,
        targetDate: body.targetDate ?? null,
      },
      select: {
        id: true,
        title: true,
        description: true,
        targetDate: true,
        status: true,
        achievedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    }),

  async updateGoal(userId: string, id: string, body: UpdateGoalBody) {
    const existing = await prisma.learningGoal.findFirst({
      where: { id, userId },
      select: { id: true, achievedAt: true },
    });
    if (!existing) throw notFound("goal");
    const { title, description, targetDate, status } = body;
    return prisma.learningGoal.update({
      where: { id: existing.id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(targetDate !== undefined && { targetDate }),
        ...(status !== undefined && {
          status,
          achievedAt: status === "achieved" ? (existing.achievedAt ?? new Date()) : null,
        }),
      },
      select: {
        id: true,
        title: true,
        description: true,
        targetDate: true,
        status: true,
        achievedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  async deleteGoal(userId: string, id: string) {
    const existing = await prisma.learningGoal.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!existing) throw notFound("goal");
    await prisma.learningGoal.delete({ where: { id: existing.id } });
    return null;
  },
};
