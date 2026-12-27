import { beforeEach, describe, expect, it, vi } from "vitest";
import { hasPremium } from "@/lib/entitlements.js";
import { prisma } from "@/lib/prisma.js";
import { resourceService } from "./resources.service.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: {
    resource: { findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    searchLog: { create: vi.fn() },
  },
}));
vi.mock("@/lib/entitlements.js", () => ({ hasPremium: vi.fn() }));

const card = {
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
};

const detail = {
  ...card,
  externalUrl: "https://example.com/r1",
  linkCheckedAt: new Date("2027-01-01T00:00:00Z"),
  licence: { name: "CC BY", url: "https://creativecommons.org/licenses/by/4.0/" },
  resourceTags: [{ tag: { name: "algebra" } }],
  resourceLinksAsFromResource: [
    {
      whyText: "Maths in film",
      toResource: { ...card, id: "r2", slug: "r2", title: "R2", format: "video" },
    },
  ],
  resourceCategories: [
    { isPrimary: true, category: { id: "c1", name: "Maths", slug: "maths" } },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.resource.findMany).mockResolvedValue([]);
});

describe("resourceService detail and Premium lock", () => {
  it("returns the locked preview for Premium: no direct link in the public payload", async () => {
    vi.mocked(prisma.resource.findFirst).mockResolvedValue({ ...detail, tier: "premium" } as never);
    const result = await resourceService.get("r1");
    expect(result.externalUrl).toBeNull();
    expect(JSON.stringify(result)).not.toContain("https://example.com/r1");
  });

  it("returns interdisciplinary links with their reason and tags", async () => {
    vi.mocked(prisma.resource.findFirst).mockResolvedValue({ ...detail, tier: "free" } as never);
    const result = await resourceService.get("r1");
    expect(result.externalUrl).toBe("https://example.com/r1");
    expect(result.interdisciplinaryLinks).toEqual([
      expect.objectContaining({
        why: "Maths in film",
        resource: expect.objectContaining({ title: "R2" }),
      }),
    ]);
    expect(result.tags).toEqual(["algebra"]);
  });

  it("refuses Premium access without an active entitlement", async () => {
    vi.mocked(prisma.resource.findFirst).mockResolvedValue({
      externalUrl: "https://example.com/premium",
      tier: "premium",
    } as never);
    vi.mocked(hasPremium).mockResolvedValue(false);
    await expect(resourceService.getAccess("r1", "u1")).rejects.toMatchObject({ statusCode: 403 });
  });

  it("returns the link to a member with an active entitlement", async () => {
    vi.mocked(prisma.resource.findFirst).mockResolvedValue({
      externalUrl: "https://example.com/premium",
      tier: "premium",
    } as never);
    vi.mocked(hasPremium).mockResolvedValue(true);
    await expect(resourceService.getAccess("r1", "u1")).resolves.toEqual({
      externalUrl: "https://example.com/premium",
    });
  });
});

describe("resourceService random discovery", () => {
  it("returns null when nothing is published", async () => {
    vi.mocked(prisma.resource.count).mockResolvedValue(0);
    await expect(resourceService.random()).resolves.toBeNull();
    expect(prisma.resource.findFirst).not.toHaveBeenCalled();
  });

  it("picks one published resource at a random position", async () => {
    vi.mocked(prisma.resource.count).mockResolvedValue(10);
    vi.spyOn(Math, "random").mockReturnValue(0.35);
    vi.mocked(prisma.resource.findFirst).mockResolvedValue(card as never);
    const result = await resourceService.random();
    expect(result).toMatchObject({ id: "r1", title: "R1" });
    expect(vi.mocked(prisma.resource.findFirst).mock.calls[0]?.[0]).toMatchObject({
      where: { workflowStatus: "published" },
      skip: 3,
    });
    vi.restoreAllMocks();
  });
});
