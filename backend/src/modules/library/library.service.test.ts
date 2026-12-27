import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma.js";
import { libraryService } from "./library.service.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: {
    resource: { count: vi.fn() },
    userResource: { upsert: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    learningGoal: {
      findMany: vi.fn(),
      create: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

const resourceId = "11111111-1111-4111-8111-111111111111";

const cardRow = {
  id: resourceId,
  slug: "algebra",
  title: "Algebra",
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
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.resource.count).mockResolvedValue(1);
});

describe("libraryService progress, notes and history", () => {
  it("upserts progress for only the signed-in person", async () => {
    vi.mocked(prisma.userResource.upsert).mockResolvedValue({
      resourceId,
      status: "completed",
      note: "Done",
      completedAt: new Date(),
      updatedAt: new Date(),
    } as never);
    await libraryService.setProgress("u1", resourceId, { status: "completed", note: "Done" });
    expect(prisma.userResource.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId_resourceId: { userId: "u1", resourceId } },
        create: expect.objectContaining({ userId: "u1", status: "completed", note: "Done" }),
      }),
    );
  });

  it("refuses progress on a resource that is not public", async () => {
    vi.mocked(prisma.resource.count).mockResolvedValue(0);
    await expect(
      libraryService.setProgress("u1", resourceId, { status: "in_progress" }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(prisma.userResource.upsert).not.toHaveBeenCalled();
  });

  it("scopes progress and notes queries to the owner and public resources", async () => {
    vi.mocked(prisma.userResource.findMany).mockResolvedValue([
      { status: "completed", completedAt: new Date(), note: "Done", updatedAt: new Date(), resource: cardRow },
      { status: "in_progress", completedAt: null, note: null, updatedAt: new Date(), resource: cardRow },
    ] as never);
    vi.mocked(prisma.userResource.count).mockResolvedValue(2);
    const progress = await libraryService.progress("u1", { page: 1, pageSize: 20 });
    expect(progress.totalRecords).toBe(2);
    expect(progress.items[0]).toMatchObject({ status: "completed", resource: { title: "Algebra" } });
    expect(vi.mocked(prisma.userResource.findMany).mock.calls[0]?.[0]?.where).toMatchObject({
      userId: "u1",
      status: { in: ["in_progress", "completed"] },
      resource: { workflowStatus: "published" },
    });

    vi.mocked(prisma.userResource.findMany).mockResolvedValue([
      { status: "in_progress", note: "Revise fractions", updatedAt: new Date(), resource: cardRow },
    ] as never);
    vi.mocked(prisma.userResource.count).mockResolvedValue(1);
    const notes = await libraryService.notes("u1", { page: 1, pageSize: 20 });
    expect(notes.items[0]).toMatchObject({ note: "Revise fractions" });
    expect(vi.mocked(prisma.userResource.findMany).mock.calls[1]?.[0]?.where).toMatchObject({
      userId: "u1",
      note: { not: null },
      resource: { workflowStatus: "published" },
    });
  });
});

describe("libraryService goals", () => {
  it("lists only the person's goals and filters by status", async () => {
    vi.mocked(prisma.learningGoal.findMany).mockResolvedValue([{ id: "g1", title: "Finish" }] as never);
    await libraryService.goals("u1", { status: "active" });
    expect(vi.mocked(prisma.learningGoal.findMany).mock.calls[0]?.[0]?.where).toEqual({
      userId: "u1",
      status: "active",
    });
  });

  it("creates a goal for the signed-in person", async () => {
    vi.mocked(prisma.learningGoal.create).mockResolvedValue({ id: "g1", title: "Finish" } as never);
    await libraryService.createGoal("u1", { title: "Finish" });
    expect(prisma.learningGoal.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { userId: "u1", title: "Finish", description: null, targetDate: null },
      }),
    );
  });

  it("refuses changing someone else's goal", async () => {
    vi.mocked(prisma.learningGoal.findFirst).mockResolvedValue(null);
    await expect(libraryService.updateGoal("u1", "g1", { status: "achieved" })).rejects.toMatchObject({
      statusCode: 404,
    });
    expect(prisma.learningGoal.update).not.toHaveBeenCalled();
  });

  it("sets achievedAt when a goal is achieved and clears it otherwise", async () => {
    vi.mocked(prisma.learningGoal.findFirst).mockResolvedValue({ id: "g1", achievedAt: null } as never);
    vi.mocked(prisma.learningGoal.update).mockResolvedValue({ id: "g1", status: "achieved" } as never);
    await libraryService.updateGoal("u1", "g1", { status: "achieved" });
    expect(prisma.learningGoal.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "achieved", achievedAt: expect.any(Date) }),
      }),
    );
    vi.mocked(prisma.learningGoal.findFirst).mockResolvedValue({
      id: "g1",
      achievedAt: new Date(),
    } as never);
    await libraryService.updateGoal("u1", "g1", { status: "active" });
    expect(vi.mocked(prisma.learningGoal.update).mock.calls[1]?.[0]?.data).toMatchObject({
      status: "active",
      achievedAt: null,
    });
  });

  it("deletes only a goal the person owns", async () => {
    vi.mocked(prisma.learningGoal.findFirst).mockResolvedValue(null);
    await expect(libraryService.deleteGoal("u1", "g1")).rejects.toMatchObject({ statusCode: 404 });
    expect(prisma.learningGoal.delete).not.toHaveBeenCalled();
  });
});
