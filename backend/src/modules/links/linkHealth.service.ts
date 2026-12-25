import type { Prisma } from "@/generated/prisma/client.js";
import { prisma } from "@/lib/prisma.js";
import { paginated, toSkipTake } from "@/utils/pagination.js";
import type { LinkHealthQuery } from "./linkHealth.validators.js";

export const linkHealthService = {
  async list(query: LinkHealthQuery) {
    const where: Prisma.ResourceWhereInput = {
      ...(query.status && { linkStatus: query.status }),
    };
    const [items, total] = await Promise.all([
      prisma.resource.findMany({
        where,
        select: {
          id: true,
          title: true,
          slug: true,
          externalUrl: true,
          workflowStatus: true,
          linkStatus: true,
          linkCheckedAt: true,
          linkFailCount: true,
          updatedAt: true,
        },
        orderBy: [{ linkFailCount: "desc" }, { updatedAt: "desc" }, { id: "asc" }],
        ...toSkipTake(query),
      }),
      prisma.resource.count({ where }),
    ]);
    return paginated(items, total, query);
  },
};
