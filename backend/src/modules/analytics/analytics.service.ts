import { prisma } from "@/lib/prisma.js";
import { paginated, toSkipTake } from "@/utils/pagination.js";
import type { AnalyticsQuery, ZeroResultQuery } from "./analytics.validators.js";

const DAY = 24 * 60 * 60 * 1000;

export const analyticsService = {
  /** Aggregate counts only. No person, email or individual search result is returned. */
  async overview(query: AnalyticsQuery) {
    const now = new Date();
    const since = new Date(now.getTime() - query.days * DAY);
    const [
      totalResources,
      publishedResources,
      premiumPublished,
      totalUsers,
      waitlistTotal,
      waitlistNew,
      activeEntitlements,
      activeBetaMembers,
      zeroResultCount,
      topZeroResultQueries,
    ] = await Promise.all([
      prisma.resource.count(),
      prisma.resource.count({ where: { workflowStatus: "published" } }),
      prisma.resource.count({ where: { workflowStatus: "published", tier: "premium" } }),
      prisma.user.count(),
      prisma.waitlistEntry.count(),
      prisma.waitlistEntry.count({ where: { createdAt: { gte: since } } }),
      prisma.entitlement.count({
        where: {
          status: "active",
          startsAt: { lte: now },
          OR: [{ endsAt: null }, { endsAt: { gt: now } }],
        },
      }),
      prisma.entitlement.count({
        where: {
          status: "active",
          source: "beta_cohort",
          startsAt: { lte: now },
          endsAt: { gt: now },
          betaCohort: { is: { accessEndsAt: { gt: now } } },
        },
      }),
      prisma.searchLog.count({
        where: { createdAt: { gte: since }, resultCount: 0 },
      }),
      prisma.searchLog.groupBy({
        by: ["queryText"],
        where: { createdAt: { gte: since }, resultCount: 0 },
        _count: { queryText: true },
        orderBy: { _count: { queryText: "desc" } },
        take: 10,
      }),
    ]);

    return {
      range: { days: query.days, since },
      resources: { total: totalResources, published: publishedResources, premiumPublished },
      people: { totalUsers, waitlistTotal, waitlistNew },
      access: { activeEntitlements, activeBetaMembers },
      searches: {
        zeroResultCount,
        topZeroResultQueries: topZeroResultQueries.map((row) => ({
          query: row.queryText,
          count: row._count.queryText,
        })),
      },
    };
  },

  async zeroResults(query: ZeroResultQuery) {
    const where = { resultCount: 0 };
    const [items, total] = await Promise.all([
      prisma.searchLog.findMany({
        where,
        select: { id: true, queryText: true, resultCount: true, createdAt: true },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        ...toSkipTake(query),
      }),
      prisma.searchLog.count({ where }),
    ]);
    return paginated(items, total, query);
  },
};
