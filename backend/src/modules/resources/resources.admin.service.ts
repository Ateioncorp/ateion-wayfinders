import { hasPermission, type Permission } from "@/config/permissions.js";
import { Prisma, type PlatformRole, type WorkflowStatus } from "@/generated/prisma/client.js";
import { recordAudit } from "@/lib/audit.js";
import { sha256 } from "@/lib/crypto.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { paginated, toSkipTake } from "@/utils/pagination.js";
import { youtubeVideoId } from "@/utils/resourceUrl.js";
import { slugify } from "@/utils/slug.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { readDetails } from "./resources.cards.js";
import { HANDPICKED_SLUG } from "./resources.service.js";
import type {
  AdminListQuery,
  BulkEditBody,
  CreateResourceBody,
  ResourceLinkBody,
  RightsBody,
  UpdateResourceBody,
  WorkflowTransitionBody,
} from "./resources.validators.js";

type Tx = Prisma.TransactionClient;
interface Actor {
  id: string;
  roles: readonly PlatformRole[];
}

const refuse = (message: string, status: number = STATUS_CODES.BAD_REQUEST) =>
  new ApiError(message, status);

/** Names in scripts without Latin letters have no readable slug, so they get a stable code. */
const nameSlug = (name: string) => slugify(name).slice(0, 90) || `n-${sha256(name).slice(0, 12)}`;

const uniqueSlug = async (tx: Tx, title: string) => {
  const base = slugify(title).slice(0, 200).replace(/-+$/, "") || "resource";
  const taken = await tx.resource.findMany({
    where: { slug: { startsWith: base } },
    select: { slug: true },
  });
  const slugs = new Set(taken.map(({ slug }) => slug));
  if (!slugs.has(base)) return base;
  let number = 2;
  while (slugs.has(`${base}-${number}`)) number++;
  return `${base}-${number}`;
};

const uniqueNames = (names: string[]) => [
  ...new Map(names.map((name) => [nameSlug(name), name])).entries(),
];

/** Writes all names at once: one query per name is too slow when the database is far away. */
const setTags = async (tx: Tx, resourceId: string, names: string[]) => {
  await tx.resourceTag.deleteMany({ where: { resourceId } });
  const wanted = uniqueNames(names).map(([slug, name]) => ({ slug, name }));
  if (wanted.length === 0) return;
  await tx.tag.createMany({ data: wanted, skipDuplicates: true });
  const tags = await tx.tag.findMany({
    where: { slug: { in: wanted.map(({ slug }) => slug) } },
    select: { id: true },
  });
  await tx.resourceTag.createMany({ data: tags.map(({ id }) => ({ resourceId, tagId: id })) });
};

const setCreators = async (tx: Tx, resourceId: string, names: string[]) => {
  await tx.resourceCreator.deleteMany({ where: { resourceId } });
  const wanted = uniqueNames(names).map(([slug, name]) => ({ slug, name }));
  if (wanted.length === 0) return;
  const slugs = wanted.map(({ slug }) => slug);
  await tx.creator.createMany({ data: wanted, skipDuplicates: true });
  const creators = await tx.creator.findMany({
    where: { slug: { in: slugs } },
    select: { id: true, slug: true },
  });
  await tx.resourceCreator.createMany({
    data: creators.map(({ id, slug }) => ({
      resourceId,
      creatorId: id,
      position: slugs.indexOf(slug),
    })),
  });
};

const setCategories = async (tx: Tx, resourceId: string, primaryId: string, others: string[]) => {
  const ids = [...new Set([primaryId, ...others])];
  if ((await tx.category.count({ where: { id: { in: ids } } })) !== ids.length) {
    throw refuse("Choose categories from the list");
  }
  await tx.resourceCategory.deleteMany({ where: { resourceId } });
  await tx.resourceCategory.createMany({
    data: ids.map((categoryId) => ({
      resourceId,
      categoryId,
      isPrimary: categoryId === primaryId,
    })),
  });
};

/** YouTube links keep only their video ID on our side. */
const setYoutubeVideo = async (tx: Tx, resourceId: string, link: string) => {
  await tx.youtubeVideo.deleteMany({ where: { resourceId } });
  const videoId = youtubeVideoId(link);
  if (videoId) await tx.youtubeVideo.create({ data: { resourceId, videoId } });
};

const refuseDuplicate = async (tx: Tx, externalUrl: string, id?: string) => {
  const videoId = youtubeVideoId(externalUrl);
  const same = await tx.resource.findFirst({
    where: {
      OR: [{ externalUrl }, ...(videoId ? [{ youtubeVideo: { videoId } }] : [])],
      ...(id && { NOT: { id } }),
    },
    select: { title: true },
  });
  if (same) throw refuse(`This link is already here as "${same.title}"`, STATUS_CODES.CONFLICT);
};

const moveTo = async (
  tx: Tx,
  id: string,
  fromStatus: WorkflowStatus | null,
  toStatus: WorkflowStatus,
  actorUserId: string,
  note?: string,
) => {
  await tx.resource.update({
    where: { id },
    data: {
      workflowStatus: toStatus,
      // The editor opened the link to check it, so this is also the date it was last verified.
      ...(toStatus === "published" && {
        publishedAt: new Date(),
        linkStatus: "ok",
        linkCheckedAt: new Date(),
      }),
    },
  });
  await tx.resourceWorkflowEvent.create({
    data: { resourceId: id, fromStatus, toStatus, actorUserId, note },
  });
};

const adminSelect = {
  id: true,
  slug: true,
  title: true,
  summary: true,
  format: true,
  difficulty: true,
  language: true,
  sourceName: true,
  externalUrl: true,
  accessType: true,
  tier: true,
  licenceId: true,
  rightsStatus: true,
  rightsNotes: true,
  workflowStatus: true,
  details: true,
  publishedAt: true,
  updatedAt: true,
  resourceCategories: { select: { categoryId: true, isPrimary: true } },
  resourceCreators: {
    select: { creator: { select: { name: true } } },
    orderBy: { position: "asc" },
  },
  resourceTags: { select: { tag: { select: { name: true } } } },
  collectionItems: {
    where: { collection: { slug: HANDPICKED_SLUG } },
    select: { collectionId: true },
  },
  resourceQualityLabels: {
    select: { label: { select: { id: true, name: true, slug: true } } },
    orderBy: { label: { name: "asc" } },
  },
} satisfies Prisma.ResourceSelect;

const toAdminResource = ({
  details,
  resourceCategories,
  resourceCreators,
  resourceTags,
  collectionItems,
  resourceQualityLabels,
  ...row
}: Prisma.ResourceGetPayload<{ select: typeof adminSelect }>) => ({
  ...row,
  primaryCategoryId: resourceCategories.find(({ isPrimary }) => isPrimary)?.categoryId ?? null,
  otherCategoryIds: resourceCategories.filter((c) => !c.isPrimary).map((c) => c.categoryId),
  creators: resourceCreators.map(({ creator }) => creator.name),
  tags: resourceTags.map(({ tag }) => tag.name),
  prerequisites: readDetails(details).prerequisites ?? [],
  durationMinutes: readDetails(details).durationMinutes ?? null,
  isHandpicked: collectionItems.length > 0,
  qualityLabels: resourceQualityLabels.map(({ label }) => label),
});

const load = async (tx: Tx, id: string) =>
  toAdminResource(await tx.resource.findUniqueOrThrow({ where: { id }, select: adminSelect }));

type LoadedResource = Awaited<ReturnType<typeof load>>;

const checkPublishable = async (tx: Tx, resource: LoadedResource) => {
  if (resource.rightsStatus !== "cleared") throw refuse("Check the rights before publishing");
  if (!resource.summary) throw refuse("Write a summary before publishing");
  if (!resource.primaryCategoryId) throw refuse("Choose a main category before publishing");
  if (resource.tier === "premium") {
    const licence =
      resource.licenceId && (await tx.licence.findUnique({ where: { id: resource.licenceId } }));
    if (!licence || !licence.allowsCommercial) {
      throw refuse("Premium needs a licence that allows commercial use");
    }
  }
};

const setQualityLabelsInTx = async (tx: Tx, resourceId: string, labelIds: string[]) => {
  const ids = [...new Set(labelIds)];
  if (
    ids.length > 0 &&
    (await tx.qualityLabel.count({ where: { id: { in: ids } } })) !== ids.length
  ) {
    throw refuse("Choose quality labels from the list");
  }
  await tx.resourceQualityLabel.deleteMany({ where: { resourceId } });
  if (ids.length > 0) {
    await tx.resourceQualityLabel.createMany({
      data: ids.map((labelId) => ({ resourceId, labelId })),
    });
  }
};

const toDetails = (durationMinutes: number | null, prerequisites: string[]) => ({
  ...(durationMinutes && { durationMinutes }),
  ...(prerequisites.length > 0 && { prerequisites }),
});

/** What each change to the rights answers depends on. Changing one means checking again. */
const RIGHTS_FIELDS = ["externalUrl", "licenceId", "tier", "accessType"] as const;

export const createResource = async (tx: Tx, body: CreateResourceBody, actorUserId: string) => {
  const {
    primaryCategoryId, otherCategoryIds, creators, tags, prerequisites, durationMinutes, ...fields
  } = body; // prettier-ignore
  await refuseDuplicate(tx, body.externalUrl);
  const { id } = await tx.resource.create({
    data: {
      ...fields,
      slug: await uniqueSlug(tx, body.title),
      provider: youtubeVideoId(body.externalUrl) ? "youtube" : "manual",
      details: toDetails(durationMinutes, prerequisites),
      createdBy: actorUserId,
    },
    select: { id: true },
  });
  await setCategories(tx, id, primaryCategoryId, otherCategoryIds);
  await setCreators(tx, id, creators);
  await setTags(tx, id, tags);
  await setYoutubeVideo(tx, id, body.externalUrl);
  await tx.resourceWorkflowEvent.create({
    data: { resourceId: id, toStatus: "draft", actorUserId },
  });
  await recordAudit(tx, {
    actorUserId,
    action: "resource.create",
    entityType: "resource",
    entityId: id,
  });
  return id;
};

export const resourceAdminService = {
  async list(query: AdminListQuery) {
    const where: Prisma.ResourceWhereInput = {
      workflowStatus: query.status,
      rightsStatus: query.rights,
      ...(query.search && {
        OR: [
          { title: { contains: query.search, mode: "insensitive" } },
          { sourceName: { contains: query.search, mode: "insensitive" } },
          { externalUrl: { contains: query.search, mode: "insensitive" } },
        ],
      }),
    };
    const [rows, total] = await Promise.all([
      prisma.resource.findMany({
        where,
        select: {
          id: true,
          title: true,
          format: true,
          sourceName: true,
          tier: true,
          rightsStatus: true,
          workflowStatus: true,
          updatedAt: true,
        },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        ...toSkipTake(query),
      }),
      prisma.resource.count({ where }),
    ]);
    return paginated(rows, total, query);
  },

  get: (id: string) => load(prisma, id),

  licences: () =>
    prisma.licence.findMany({
      select: { id: true, code: true, name: true, allowsCommercial: true },
      orderBy: { name: "asc" },
    }),

  create: (body: CreateResourceBody, actor: Actor) =>
    prisma.$transaction(async (tx) => load(tx, await createResource(tx, body, actor.id))),

  /**
   * A live resource may only be changed by someone who may publish. Changing what the rights check
   * was about takes it offline until it is checked again.
   */
  update: (id: string, body: UpdateResourceBody, actor: Actor) =>
    prisma.$transaction(async (tx) => {
      const before = await load(tx, id);
      if (
        before.workflowStatus === "published" &&
        !hasPermission(actor.roles, "resource:publish")
      ) {
        throw refuse("This is live. Ask an admin to change it.", STATUS_CODES.FORBIDDEN);
      }
      const {
        primaryCategoryId, otherCategoryIds, creators, tags, prerequisites, durationMinutes, ...fields
      } = body; // prettier-ignore
      if (body.externalUrl && body.externalUrl !== before.externalUrl) {
        await refuseDuplicate(tx, body.externalUrl, id);
        await setYoutubeVideo(tx, id, body.externalUrl);
      }
      const checkAgain = RIGHTS_FIELDS.some(
        (field) => body[field] !== undefined && body[field] !== before[field],
      );
      await tx.resource.update({
        where: { id },
        data: {
          ...fields,
          ...(body.externalUrl && {
            provider: youtubeVideoId(body.externalUrl) ? "youtube" : "manual",
          }),
          ...((prerequisites !== undefined || durationMinutes !== undefined) && {
            details: toDetails(
              durationMinutes === undefined ? before.durationMinutes : durationMinutes,
              prerequisites ?? before.prerequisites,
            ),
          }),
          // A takedown or restriction is only lifted on purpose, never by an edit.
          ...(checkAgain && before.rightsStatus === "cleared" && { rightsStatus: "unchecked" }),
        },
      });
      if (primaryCategoryId || otherCategoryIds) {
        const primary = primaryCategoryId ?? before.primaryCategoryId;
        if (!primary) throw refuse("Choose a main category");
        await setCategories(tx, id, primary, otherCategoryIds ?? before.otherCategoryIds);
      }
      if (creators) await setCreators(tx, id, creators);
      if (tags) await setTags(tx, id, tags);
      if (checkAgain && before.workflowStatus === "published") {
        await moveTo(tx, id, "published", "draft", actor.id, "Rights must be checked again");
      }
      await recordAudit(tx, {
        actorUserId: actor.id,
        action: "resource.update",
        entityType: "resource",
        entityId: id,
        metadata: { fields: Object.keys(body) },
      });
      return load(tx, id);
    }),

  /** Anything but "cleared" takes a live resource offline at once. */
  setRights: (id: string, body: RightsBody, actor: Actor) =>
    prisma.$transaction(async (tx) => {
      const { workflowStatus } = await load(tx, id);
      await tx.resource.update({ where: { id }, data: body });
      if (body.rightsStatus !== "cleared" && workflowStatus === "published") {
        const to = body.rightsStatus === "takedown" ? "archived" : "draft";
        await moveTo(tx, id, workflowStatus, to, actor.id, `Rights: ${body.rightsStatus}`);
      }
      await recordAudit(tx, {
        actorUserId: actor.id,
        action: "resource.rights",
        entityType: "resource",
        entityId: id,
        metadata: { rightsStatus: body.rightsStatus },
      });
      return load(tx, id);
    }),

  publish: (id: string, actor: Actor) =>
    prisma.$transaction(async (tx) => {
      const resource = await load(tx, id);
      if (resource.workflowStatus === "published") throw refuse("This is already live");
      await checkPublishable(tx, resource);
      await moveTo(tx, id, resource.workflowStatus, "published", actor.id);
      await recordAudit(tx, {
        actorUserId: actor.id,
        action: "resource.publish",
        entityType: "resource",
        entityId: id,
      });
      return load(tx, id);
    }),

  archive: (id: string, actor: Actor) =>
    prisma.$transaction(async (tx) => {
      const { workflowStatus } = await load(tx, id);
      if (workflowStatus !== "archived") {
        await moveTo(tx, id, workflowStatus, "archived", actor.id);
        await recordAudit(tx, {
          actorUserId: actor.id,
          action: "resource.archive",
          entityType: "resource",
          entityId: id,
        });
      }
      return load(tx, id);
    }),

  /** The homepage row. It is an ordinary curated collection, so Phase 2 can build on it. */
  setHandpicked: (id: string, isHandpicked: boolean, actor: Actor) =>
    prisma.$transaction(async (tx) => {
      const { workflowStatus } = await load(tx, id);
      if (isHandpicked && workflowStatus !== "published") {
        throw refuse("Publish it before you feature it");
      }
      const { id: collectionId } = await tx.collection.upsert({
        where: { slug: HANDPICKED_SLUG },
        create: {
          slug: HANDPICKED_SLUG,
          title: "Handpicked",
          collectionType: "curated",
          isFeatured: true,
          ownerUserId: actor.id,
        },
        update: {},
        select: { id: true },
      });
      if (isHandpicked) {
        await tx.collectionItem.upsert({
          where: { collectionId_resourceId: { collectionId, resourceId: id } },
          create: { collectionId, resourceId: id },
          update: {},
        });
      } else {
        await tx.collectionItem.deleteMany({ where: { collectionId, resourceId: id } });
      }
      await recordAudit(tx, {
        actorUserId: actor.id,
        action: isHandpicked ? "resource.feature" : "resource.unfeature",
        entityType: "resource",
        entityId: id,
      });
      return load(tx, id);
    }),

  /** One explicit editorial step: Draft -> Review -> Rights check -> Approved -> Published. */
  transition: (id: string, body: WorkflowTransitionBody, actor: Actor) =>
    prisma.$transaction(async (tx) => {
      const resource = await load(tx, id);
      const from = resource.workflowStatus;
      if (from === body.toStatus) return resource;
      const allowed: Record<WorkflowStatus, Partial<Record<WorkflowStatus, Permission>>> = {
        draft: { in_review: "resource:edit", archived: "resource:publish" },
        in_review: {
          rights_check: "resource:review",
          draft: "resource:review",
          archived: "resource:publish",
        },
        rights_check: {
          approved: "resource:review",
          draft: "resource:review",
          archived: "resource:publish",
        },
        approved: { published: "resource:publish", archived: "resource:publish" },
        published: { archived: "resource:publish" },
        archived: {},
      };
      const permission = allowed[from]?.[body.toStatus];
      if (!permission) {
        throw refuse(`This resource cannot move from ${from} to ${body.toStatus}`);
      }
      if (!hasPermission(actor.roles, permission)) {
        throw refuse("You do not have permission to make this change", STATUS_CODES.FORBIDDEN);
      }
      if (body.toStatus === "published") await checkPublishable(tx, resource);
      await moveTo(tx, id, from, body.toStatus, actor.id, body.note ?? undefined);
      await recordAudit(tx, {
        actorUserId: actor.id,
        action: "resource.workflow",
        entityType: "resource",
        entityId: id,
        metadata: { from, to: body.toStatus },
      });
      return load(tx, id);
    }),

  /** Replace the whole set of quality labels on one resource. */
  setQualityLabels: (id: string, labelIds: string[], actor: Actor) =>
    prisma.$transaction(async (tx) => {
      await load(tx, id);
      await setQualityLabelsInTx(tx, id, labelIds);
      await recordAudit(tx, {
        actorUserId: actor.id,
        action: "resource.quality_labels",
        entityType: "resource",
        entityId: id,
        metadata: { labelIds },
      });
      return load(tx, id);
    }),

  /** Edit several resources at once. Live items still need publish permission. */
  bulkEdit: (body: BulkEditBody, actor: Actor) =>
    prisma.$transaction(async (tx) => {
      const { difficulty, language, format, tags, qualityLabelIds } = body.changes;
      let updatedCount = 0;
      for (const id of [...new Set(body.ids)]) {
        const before = await load(tx, id);
        if (
          before.workflowStatus === "published" &&
          !hasPermission(actor.roles, "resource:publish")
        ) {
          throw refuse("This is live. Ask an admin to change it.", STATUS_CODES.FORBIDDEN);
        }
        const data: Prisma.ResourceUpdateInput = {
          ...(difficulty && { difficulty }),
          ...(language && { language }),
          ...(format && { format }),
        };
        if (Object.keys(data).length > 0) await tx.resource.update({ where: { id }, data });
        if (tags !== undefined) await setTags(tx, id, tags);
        if (qualityLabelIds !== undefined) await setQualityLabelsInTx(tx, id, qualityLabelIds);
        await recordAudit(tx, {
          actorUserId: actor.id,
          action: "resource.bulk_edit",
          entityType: "resource",
          entityId: id,
          metadata: { fields: Object.keys(body.changes) },
        });
        updatedCount++;
      }
      return { updatedCount };
    }),

  async listLinks(id: string) {
    await prisma.resource.findUniqueOrThrow({ where: { id }, select: { id: true } });
    return prisma.resourceLink.findMany({
      where: { fromResourceId: id },
      select: {
        id: true,
        relation: true,
        whyText: true,
        createdAt: true,
        toResource: { select: { id: true, title: true, slug: true, workflowStatus: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  addLink: (id: string, body: ResourceLinkBody, actor: Actor) =>
    prisma.$transaction(async (tx) => {
      const [from, to] = await Promise.all([
        tx.resource.findUnique({ where: { id }, select: { id: true } }),
        tx.resource.findUnique({ where: { id: body.toResourceId }, select: { id: true } }),
      ]);
      if (!from) throw refuse("We could not find that resource", STATUS_CODES.NOT_FOUND);
      if (!to) throw refuse("Choose a resource to link", STATUS_CODES.BAD_REQUEST);
      if (from.id === to.id) throw refuse("A resource cannot link to itself");
      try {
        const link = await tx.resourceLink.create({
          data: {
            fromResourceId: id,
            toResourceId: to.id,
            relation: body.relation,
            whyText: body.whyText ?? null,
            createdBy: actor.id,
          },
          select: {
            id: true,
            relation: true,
            whyText: true,
            createdAt: true,
            toResource: { select: { id: true, title: true, slug: true, workflowStatus: true } },
          },
        });
        await recordAudit(tx, {
          actorUserId: actor.id,
          action: "resource.link_add",
          entityType: "resource",
          entityId: id,
          metadata: { toResourceId: to.id, relation: body.relation },
        });
        return link;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          throw refuse("That link is already there", STATUS_CODES.CONFLICT);
        }
        throw error;
      }
    }),

  removeLink: (id: string, linkId: string, actor: Actor) =>
    prisma.$transaction(async (tx) => {
      const link = await tx.resourceLink.findFirst({
        where: { id: linkId, fromResourceId: id },
        select: { id: true },
      });
      if (!link) throw refuse("We could not find that link", STATUS_CODES.NOT_FOUND);
      await tx.resourceLink.delete({ where: { id: linkId } });
      await recordAudit(tx, {
        actorUserId: actor.id,
        action: "resource.link_remove",
        entityType: "resource",
        entityId: id,
        metadata: { linkId },
      });
      return null;
    }),
};
