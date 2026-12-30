import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma.js";
import { commentService } from "./comments.service.js";

vi.mock("@/lib/prisma.js", () => {
  const client = {
    resource: { findFirst: vi.fn() },
    resourceComment: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    report: { count: vi.fn(), create: vi.fn() },
    auditLog: { create: vi.fn() },
    $transaction: vi.fn(),
  };
  client.$transaction.mockImplementation((run: (tx: unknown) => unknown) => run(client));
  return { prisma: client };
});

const row = {
  id: "c1",
  body: "Hi",
  createdAt: new Date(),
  userId: "u1",
  user: { displayName: "Asha" },
};
const reader = { id: "u2", roles: ["learner"] as const };
const moderator = { id: "u3", roles: ["admin"] as const };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.resource.findFirst).mockResolvedValue({ id: "r1" } as never);
});

describe("commentService.list", () => {
  it("only asks for published free resources and never hidden comments", async () => {
    vi.mocked(prisma.resourceComment.findMany).mockResolvedValue([]);
    vi.mocked(prisma.resourceComment.count).mockResolvedValue(0);
    await commentService.list("algebra", { page: 1, pageSize: 10 });
    expect(prisma.resource.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { slug: "algebra", workflowStatus: "published", tier: "free" },
      }),
    );
    expect(prisma.resourceComment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { resourceId: "r1", parentId: null, hiddenAt: null },
      }),
    );
  });

  it("marks only the viewer's own comments and hides author ids", async () => {
    vi.mocked(prisma.resourceComment.findMany).mockResolvedValue([
      { ...row, replies: [] },
    ] as never);
    vi.mocked(prisma.resourceComment.count).mockResolvedValue(1);
    const mine = await commentService.list("a", { page: 1, pageSize: 10 }, "u1");
    const other = await commentService.list("a", { page: 1, pageSize: 10 }, "u2");
    expect(mine.items[0]!.isMine).toBe(true);
    expect(other.items[0]!.isMine).toBe(false);
    expect(JSON.stringify(mine)).not.toContain("userId");
  });

  it("returns not found for a Premium or unpublished resource", async () => {
    vi.mocked(prisma.resource.findFirst).mockResolvedValue(null);
    await expect(commentService.list("premium", { page: 1, pageSize: 10 })).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});

describe("commentService.create", () => {
  it("saves a reply to a reply under the first comment", async () => {
    vi.mocked(prisma.resourceComment.findFirst).mockResolvedValue({
      id: "c2",
      parentId: "c1",
    } as never);
    vi.mocked(prisma.resourceComment.create).mockResolvedValue(row as never);
    await commentService.create("a", "u1", { body: "Thanks", parentId: "c2" });
    expect(prisma.resourceComment.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ parentId: "c1", userId: "u1" }) }),
    );
  });

  it("refuses a reply to a comment that is hidden or on another page", async () => {
    vi.mocked(prisma.resourceComment.findFirst).mockResolvedValue(null);
    await expect(
      commentService.create("a", "u1", { body: "Hi", parentId: "gone" }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(prisma.resourceComment.create).not.toHaveBeenCalled();
  });
});

describe("commentService.remove", () => {
  it("lets the author delete their own comment", async () => {
    vi.mocked(prisma.resourceComment.findUnique).mockResolvedValue({
      userId: "u2",
      hiddenAt: null,
    } as never);
    await commentService.remove("c1", reader);
    expect(prisma.resourceComment.delete).toHaveBeenCalledWith({ where: { id: "c1" } });
  });

  it("refuses someone else's comment for a learner", async () => {
    vi.mocked(prisma.resourceComment.findUnique).mockResolvedValue({
      userId: "u1",
      hiddenAt: null,
    } as never);
    await expect(commentService.remove("c1", reader)).rejects.toMatchObject({ statusCode: 403 });
    expect(prisma.resourceComment.delete).not.toHaveBeenCalled();
    expect(prisma.resourceComment.update).not.toHaveBeenCalled();
  });

  it("lets a moderator hide it, and writes an audit entry", async () => {
    vi.mocked(prisma.resourceComment.findUnique).mockResolvedValue({
      userId: "u1",
      hiddenAt: null,
    } as never);
    await commentService.remove("c1", moderator);
    expect(prisma.resourceComment.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ hiddenBy: "u3" }) }),
    );
    expect(prisma.auditLog.create).toHaveBeenCalled();
    expect(prisma.resourceComment.delete).not.toHaveBeenCalled();
  });
});

describe("commentService.report", () => {
  it("adds one report to the shared queue", async () => {
    vi.mocked(prisma.resourceComment.findFirst).mockResolvedValue({
      body: "Rude",
      resourceId: "r1",
    } as never);
    vi.mocked(prisma.report.count).mockResolvedValue(0);
    await commentService.report("c1", "u2", { reason: "Insult" });
    expect(prisma.report.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        reportType: "comment",
        commentId: "c1",
        reporterUserId: "u2",
      }),
    });
  });

  it("does not add a second open report from the same person", async () => {
    vi.mocked(prisma.resourceComment.findFirst).mockResolvedValue({
      body: "Rude",
      resourceId: "r1",
    } as never);
    vi.mocked(prisma.report.count).mockResolvedValue(1);
    await commentService.report("c1", "u2", {});
    expect(prisma.report.create).not.toHaveBeenCalled();
  });
});
