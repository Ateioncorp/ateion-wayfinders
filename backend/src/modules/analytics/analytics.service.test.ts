import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma.js";
import { analyticsService } from "./analytics.service.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: {
    resource: { count: vi.fn() },
    user: { count: vi.fn() },
    waitlistEntry: { count: vi.fn() },
    entitlement: { count: vi.fn() },
    searchLog: { count: vi.fn(), groupBy: vi.fn(), findMany: vi.fn() },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("analyticsService", () => {
  it("returns aggregate counts and top zero-result queries only", async () => {
    vi.mocked(prisma.resource.count).mockResolvedValueOnce(10).mockResolvedValueOnce(8).mockResolvedValueOnce(2);
    vi.mocked(prisma.user.count).mockResolvedValue(40);
    vi.mocked(prisma.waitlistEntry.count).mockResolvedValueOnce(12).mockResolvedValueOnce(3);
    vi.mocked(prisma.entitlement.count).mockResolvedValueOnce(5).mockResolvedValueOnce(2);
    vi.mocked(prisma.searchLog.count).mockResolvedValue(4);
    vi.mocked(prisma.searchLog.groupBy).mockResolvedValue([
      { queryText: "quantum", _count: { queryText: 3 } },
    ] as never);

    const overview = await analyticsService.overview({ days: 30 });

    expect(overview).toMatchObject({
      resources: { total: 10, published: 8, premiumPublished: 2 },
      people: { totalUsers: 40, waitlistTotal: 12, waitlistNew: 3 },
      access: { activeEntitlements: 5, activeBetaMembers: 2 },
      searches: { zeroResultCount: 4, topZeroResultQueries: [{ query: "quantum", count: 3 }] },
    });
    expect(JSON.stringify(overview)).not.toContain("email");
    expect(overview.range.days).toBe(30);
  });

  it("lists zero-result searches without a user relation", async () => {
    vi.mocked(prisma.searchLog.findMany).mockResolvedValue([
      { id: "s1", queryText: "missing topic", resultCount: 0, createdAt: new Date() },
    ] as never);
    vi.mocked(prisma.searchLog.count).mockResolvedValue(1);
    const page = await analyticsService.zeroResults({ page: 1, pageSize: 20 });
    expect(page.totalRecords).toBe(1);
    const call = vi.mocked(prisma.searchLog.findMany).mock.calls[0]?.[0];
    expect(call?.where).toEqual({ resultCount: 0 });
    expect(call?.select).toEqual({
      id: true,
      queryText: true,
      resultCount: true,
      createdAt: true,
    });
  });
});
