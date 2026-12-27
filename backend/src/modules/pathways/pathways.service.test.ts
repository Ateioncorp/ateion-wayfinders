import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma.js";
import { pathwaysService } from "./pathways.service.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: {
    pathway: { findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn() },
    userResource: { findMany: vi.fn() },
    pathwayEnrollment: { findMany: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
    $transaction: vi.fn(),
  },
}));

const tx = {
  pathway: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  pathwayStage: { deleteMany: vi.fn(), create: vi.fn() },
  pathwayItem: { createMany: vi.fn(), count: vi.fn() },
  pathwayEnrollment: { upsert: vi.fn() },
  category: { count: vi.fn() },
  resource: { count: vi.fn() },
  auditLog: { create: vi.fn() },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.$transaction).mockImplementation((async (fn: (client: typeof tx) => unknown) => fn(tx)) as never);
  vi.mocked(prisma.userResource.findMany).mockResolvedValue([]);
  vi.mocked(prisma.pathwayEnrollment.findFirst).mockResolvedValue({ startedAt: new Date(), completedAt: null } as never);
});

describe("pathwaysService", () => {
  it("refuses publishing a pathway with no published resources", async () => {
    tx.pathway.findUnique.mockResolvedValue({ id: "p1" });
    tx.pathwayItem.count.mockResolvedValue(0);
    await expect(pathwaysService.setStatus("p1", "published", "actor1")).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(tx.pathway.update).not.toHaveBeenCalled();
  });

  it("replaces stages in order and records the change", async () => {
    tx.pathway.findUnique
      .mockResolvedValueOnce({ id: "p1" })
      .mockResolvedValueOnce({
        id: "p1",
        pathwayStages: [],
      });
    tx.resource.count.mockResolvedValue(1);
    tx.pathwayStage.create.mockResolvedValue({ id: "s1" });
    await pathwaysService.setStages(
      "p1",
      {
        stages: [
          {
            title: "Start",
            description: null,
            items: [
              {
                resourceId: "11111111-1111-4111-8111-111111111111",
                isOptional: false,
              },
            ],
          },
        ],
      },
      "actor1",
    );
    expect(tx.pathwayStage.deleteMany).toHaveBeenCalledWith({ where: { pathwayId: "p1" } });
    expect(tx.pathwayItem.createMany).toHaveBeenCalledWith({
      data: [
        {
          stageId: "s1",
          resourceId: "11111111-1111-4111-8111-111111111111",
          position: 0,
          isOptional: false,
        },
      ],
    });
    expect(tx.auditLog.create).toHaveBeenCalled();
  });

  it("computes required progress without counting optional items", async () => {
    vi.mocked(prisma.pathway.findFirst).mockResolvedValue({
      id: "p1",
      slug: "stats",
      title: "Stats",
      description: null,
      difficulty: "beginner",
      category: null,
      pathwayEnrollments: [{ startedAt: new Date(), completedAt: null }],
      pathwayStages: [
        {
          id: "s1",
          position: 0,
          title: "Start",
          description: null,
          pathwayItems: [
            {
              resourceId: "r1",
              isOptional: false,
              resource: {
                id: "r1",
                slug: "r1",
                title: "R1",
                summary: null,
                format: "article",
                difficulty: "beginner",
                language: "en",
                sourceName: null,
                accessType: "open",
                tier: "free",
                details: {},
                resourceCategories: [],
                resourceCreators: [],
                resourceQualityLabels: [],
              },
            },
            {
              resourceId: "r2",
              isOptional: true,
              resource: {
                id: "r2",
                slug: "r2",
                title: "R2",
                summary: null,
                format: "article",
                difficulty: "beginner",
                language: "en",
                sourceName: null,
                accessType: "open",
                tier: "free",
                details: {},
                resourceCategories: [],
                resourceCreators: [],
                resourceQualityLabels: [],
              },
            },
          ],
        },
      ],
    } as never);
    vi.mocked(prisma.userResource.findMany).mockResolvedValue([
      { resourceId: "r1", status: "completed" },
    ] as never);
    // toCard expects card fields; only the status math is asserted here.
    const progress = await pathwaysService.progressForUser("u1", "stats");
    expect(progress.progress).toMatchObject({
      requiredItems: 1,
      completedRequired: 1,
      percent: 100,
      complete: true,
    });
    expect(prisma.pathwayEnrollment.update).toHaveBeenCalled();
  });
});
