import { hasPremium } from "@/lib/entitlements.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { paginated } from "@/utils/pagination.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { cardSelect, isPublic, readDetails, toCard } from "./resources.cards.js";
import { findResourceIds } from "./resources.search.js";
import type { ListResourcesQuery } from "./resources.validators.js";

export const HANDPICKED_SLUG = "handpicked";
const RELATED_COUNT = 4;

const notFound = () => new ApiError("We could not find that resource", STATUS_CODES.NOT_FOUND);

export const resourceService = {
  async list(query: ListResourcesQuery) {
    const { ids, total } = await findResourceIds(query);
    const rows = await prisma.resource.findMany({
      where: { id: { in: ids }, ...isPublic },
      select: cardSelect,
    });
    const byId = new Map(rows.map((row) => [row.id, toCard(row)]));
    if (query.q && query.page === 1 && total === 0) {
      // Shows which topics are missing. No user is stored with it, and old rows are deleted.
      await prisma.searchLog.create({ data: { queryText: query.q.slice(0, 300), resultCount: 0 } });
    }
    const items = ids.flatMap((id) => byId.get(id) ?? []);
    return paginated(items, total, query);
  },

  /** The languages and sources that exist, for the filter menus. */
  async filterOptions() {
    const [languages, sources] = await Promise.all([
      prisma.resource.findMany({
        where: isPublic,
        distinct: ["language"],
        select: { language: true },
        orderBy: { language: "asc" },
      }),
      prisma.resource.groupBy({
        by: ["sourceName"],
        where: { ...isPublic, sourceName: { not: null } },
        _count: true,
        orderBy: { _count: { sourceName: "desc" } },
        take: 40,
      }),
    ]);
    return {
      languages: languages.map(({ language }) => language),
      sources: sources.flatMap(({ sourceName }) => sourceName ?? []),
    };
  },

  async handpicked() {
    const items = await prisma.collectionItem.findMany({
      where: {
        collection: { slug: HANDPICKED_SLUG, collectionType: "curated" },
        resource: isPublic,
      },
      select: { resource: { select: cardSelect } },
      orderBy: { addedAt: "desc" },
      take: 8,
    });
    return items.map(({ resource }) => toCard(resource));
  },

  /** Public, so the same for everyone. A Premium item comes without its link. */
  async get(slug: string) {
    const row = await prisma.resource.findFirst({
      where: { slug, ...isPublic },
      select: {
        ...cardSelect,
        externalUrl: true,
        linkCheckedAt: true,
        licence: { select: { name: true, url: true } },
        resourceTags: { select: { tag: { select: { name: true } } } },
        resourceLinksAsFromResource: {
          where: { relation: "interdisciplinary", toResource: isPublic },
          select: { whyText: true, toResource: { select: cardSelect } },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!row) throw notFound();
    const { externalUrl, linkCheckedAt, licence, resourceTags, resourceLinksAsFromResource, ...card } = row;

    const categoryIds = row.resourceCategories.map(({ category }) => category.id);
    const related = await prisma.resource.findMany({
      where: {
        ...isPublic,
        id: { not: row.id },
        resourceCategories: { some: { categoryId: { in: categoryIds } } },
      },
      select: cardSelect,
      orderBy: { publishedAt: "desc" },
      take: RELATED_COUNT,
    });
    return {
      ...toCard(card),
      externalUrl: row.tier === "premium" ? null : externalUrl,
      lastVerifiedAt: linkCheckedAt,
      licence,
      prerequisites: readDetails(row.details).prerequisites ?? [],
      tags: resourceTags.map(({ tag }) => tag.name),
      categories: row.resourceCategories.map(({ category }) => category),
      related: related.map(toCard),
      interdisciplinaryLinks: resourceLinksAsFromResource.map(({ whyText, toResource }) => ({
        why: whyText,
        resource: toCard(toResource),
      })),
    };
  },

  /** The link of one resource. Premium links need an active entitlement. */
  async getAccess(slug: string, userId: string) {
    const row = await prisma.resource.findFirst({
      where: { slug, ...isPublic },
      select: { externalUrl: true, tier: true },
    });
    if (!row) throw notFound();
    if (row.tier === "premium" && !(await hasPremium(userId))) {
      throw new ApiError("This is part of Premium", STATUS_CODES.FORBIDDEN);
    }
    return { externalUrl: row.externalUrl };
  },
  /** One published resource at random, for the "Surprise me" button. Never includes the link. */
  async random() {
    const total = await prisma.resource.count({ where: isPublic });
    if (total === 0) return null;
    const row = await prisma.resource.findFirst({
      where: isPublic,
      orderBy: { id: "asc" },
      skip: Math.floor(Math.random() * total),
      select: cardSelect,
    });
    return row ? toCard(row) : null;
  },
};