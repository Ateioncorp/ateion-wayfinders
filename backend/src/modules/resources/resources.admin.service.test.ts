import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client.js";
import { prisma } from "@/lib/prisma.js";
import { resourceAdminService } from "./resources.admin.service.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: { $transaction: vi.fn() },
}));

const tx = {
  resource: {
    findUniqueOrThrow: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  resourceWorkflowEvent: { create: vi.fn() },
  resourceLink: { create: vi.fn(), findFirst: vi.fn(), delete: vi.fn() },
  licence: { findUnique: vi.fn() },
  qualityLabel: { count: vi.fn() },
  resourceQualityLabel: { deleteMany: vi.fn(), createMany: vi.fn() },
  tag: { upsert: vi.fn() },
  resourceTag: { deleteMany: vi.fn(), create: vi.fn() },
  auditLog: { create: vi.fn() },
};

const raw = {
  id: "r1",
  slug: "r1",
  title: "R1",
  summary: "A summary",
  format: "article",
  difficulty: "beginner",
  language: "en",
  sourceName: null,
  externalUrl: "https://example.com",
  accessType: "open",
  tier: "free",
  licenceId: null,
  rightsStatus: "cleared",
  rightsNotes: null,
  workflowStatus: "draft",
  details: {},
  publishedAt: null,
  updatedAt: new Date(),
  resourceCategories: [{ categoryId: "c1", isPrimary: true }],
  resourceCreators: [],
  resourceTags: [],
  collectionItems: [],
  resourceQualityLabels: [],
};

const actor = (roles: ("editor" | "reviewer" | "admin")[]) => ({
  id: "actor1",
  roles,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.$transaction).mockImplementation(
    (async (fn: (client: typeof tx) => unknown) => fn(tx)) as never,
  );
  tx.resource.findUniqueOrThrow.mockResolvedValue(raw);
  tx.resource.findUnique.mockResolvedValue({ id: "r1" });
});

describe("resourceAdminService workflow", () => {
  it("lets an editor move a draft into review and records the step", async () => {
    const result = await resourceAdminService.transition(
      "r1",
      { toStatus: "in_review" },
      actor(["editor"]),
    );
    expect(result.id).toBe("r1");
    expect(tx.resourceWorkflowEvent.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        resourceId: "r1",
        fromStatus: "draft",
        toStatus: "in_review",
        actorUserId: "actor1",
      }),
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: "resource.workflow" }) }),
    );
  });

  it("refuses an editor the reviewer-only step", async () => {
    tx.resource.findUniqueOrThrow.mockResolvedValue({ ...raw, workflowStatus: "in_review" });
    await expect(
      resourceAdminService.transition("r1", { toStatus: "rights_check" }, actor(["editor"])),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(tx.resourceWorkflowEvent.create).not.toHaveBeenCalled();
  });

  it("refuses an invalid jump such as draft straight to published", async () => {
    await expect(
      resourceAdminService.transition("r1", { toStatus: "published" }, actor(["admin"])),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it("refuses publishing Premium without a commercial licence", async () => {
    tx.resource.findUniqueOrThrow.mockResolvedValue({
      ...raw,
      workflowStatus: "approved",
      tier: "premium",
      licenceId: "l1",
    });
    tx.licence.findUnique.mockResolvedValue({ id: "l1", allowsCommercial: false });
    await expect(
      resourceAdminService.transition("r1", { toStatus: "published" }, actor(["admin"])),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(tx.resource.update).not.toHaveBeenCalled();
  });

  it("takes a live resource offline on a takedown and clears its published link status", async () => {
    tx.resource.findUniqueOrThrow.mockResolvedValue({
      ...raw,
      workflowStatus: "published",
    });
    await resourceAdminService.setRights(
      "r1",
      { rightsStatus: "takedown" },
      actor(["reviewer"]),
    );
    expect(tx.resourceWorkflowEvent.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ fromStatus: "published", toStatus: "archived" }),
    });
  });
});

describe("resourceAdminService bulk edit and labels", () => {
  it("refuses a bulk edit that includes a live resource for an editor", async () => {
    tx.resource.findUniqueOrThrow.mockResolvedValue({ ...raw, workflowStatus: "published" });
    await expect(
      resourceAdminService.bulkEdit(
        { ids: ["r1"], changes: { format: "video" } },
        actor(["editor"]),
      ),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(tx.resource.update).not.toHaveBeenCalled();
  });

  it("updates several drafts and records the changed fields", async () => {
    tx.resource.update.mockResolvedValue({ id: "r1" });
    const result = await resourceAdminService.bulkEdit(
      { ids: ["r1", "r1"], changes: { format: "video", tags: [] } },
      actor(["editor"]),
    );
    expect(result).toEqual({ updatedCount: 1 });
    expect(tx.resource.update).toHaveBeenCalledWith({
      where: { id: "r1" },
      data: { format: "video" },
    });
    expect(tx.resourceTag.deleteMany).toHaveBeenCalledWith({ where: { resourceId: "r1" } });
  });

  it("refuses quality labels that do not exist", async () => {
    tx.qualityLabel.count.mockResolvedValue(0);
    await expect(
      resourceAdminService.setQualityLabels(
        "r1",
        ["00000000-0000-4000-8000-000000000001"],
        actor(["editor"]),
      ),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(tx.resourceQualityLabel.createMany).not.toHaveBeenCalled();
  });

  it("replaces labels on a resource", async () => {
    tx.qualityLabel.count.mockResolvedValue(1);
    await resourceAdminService.setQualityLabels(
      "r1",
      ["00000000-0000-4000-8000-000000000001"],
      actor(["editor"]),
    );
    expect(tx.resourceQualityLabel.deleteMany).toHaveBeenCalledWith({
      where: { resourceId: "r1" },
    });
    expect(tx.resourceQualityLabel.createMany).toHaveBeenCalled();
  });
});

describe("resourceAdminService interdisciplinary links", () => {
  it("refuses linking a resource to itself", async () => {
    tx.resource.findUnique.mockResolvedValue({ id: "r1" });
    await expect(
      resourceAdminService.addLink(
        "r1",
        { toResourceId: "r1", relation: "related" },
        actor(["editor"]),
      ),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it("refuses a duplicate link", async () => {
    tx.resource.findUnique
      .mockResolvedValueOnce({ id: "r1" })
      .mockResolvedValueOnce({ id: "r2" });
    tx.resourceLink.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("duplicate", {
        code: "P2002",
        clientVersion: "test",
      }),
    );
    await expect(
      resourceAdminService.addLink(
        "r1",
        { toResourceId: "r2", relation: "related" },
        actor(["editor"]),
      ),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it("refuses removing a link that belongs to another resource", async () => {
    tx.resourceLink.findFirst.mockResolvedValue(null);
    await expect(
      resourceAdminService.removeLink("r1", "link1", actor(["editor"])),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(tx.resourceLink.delete).not.toHaveBeenCalled();
  });
});
