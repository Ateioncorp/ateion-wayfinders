import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma.js";
import { collectionsService } from "./collections.service.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: {
    collection: { findMany: vi.fn(), findFirst: vi.fn() },
    $transaction: vi.fn(),
  },
}));

const tx = {
  collection: { create: vi.fn(), findFirst: vi.fn(), update: vi.fn(), delete: vi.fn() },
  collectionItem: { deleteMany: vi.fn(), createMany: vi.fn() },
  resource: { count: vi.fn() },
  auditLog: { create: vi.fn() },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.$transaction).mockImplementation((async (fn: (client: typeof tx) => unknown) => fn(tx)) as never);
});

describe("collectionsService", () => {
  it("lists featured curated collections with a live resource count", async () => {
    vi.mocked(prisma.collection.findMany).mockResolvedValue([
      {
        id: "c1",
        slug: "start-here",
        title: "Start here",
        description: null,
        featuredRank: 1,
        updatedAt: new Date(),
        _count: { collectionItems: 4 },
      },
    ] as never);
    const [item] = await collectionsService.publicList();
    expect(item).toMatchObject({ slug: "start-here", resourceCount: 4 });
    expect(vi.mocked(prisma.collection.findMany).mock.calls[0]?.[0]?.where).toMatchObject({
      collectionType: "curated",
      isFeatured: true,
    });
  });

  it("creates a slug and records an audit event", async () => {
    tx.collection.create.mockResolvedValue({ id: "c1", slug: "digital-humanities" });
    await collectionsService.create(
      {
        title: "Digital Humanities",
        description: null,
        isFeatured: true,
        featuredRank: 2,
      },
      "actor1",
    );
    expect(tx.collection.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          slug: "digital-humanities",
          collectionType: "curated",
          ownerUserId: "actor1",
        }),
      }),
    );
    expect(tx.auditLog.create).toHaveBeenCalled();
  });

  it("refuses deleting the Handpicked collection", async () => {
    tx.collection.findFirst.mockResolvedValue({ id: "h1", slug: "handpicked" });
    await expect(collectionsService.remove("h1", "actor1")).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it("refuses items that do not exist before replacing the list", async () => {
    tx.collection.findFirst.mockResolvedValue({ id: "c1" });
    tx.resource.count.mockResolvedValue(1);
    await expect(
      collectionsService.setItems(
        "c1",
        {
          resourceIds: [
            "11111111-1111-4111-8111-111111111111",
            "22222222-2222-4222-8222-222222222222",
          ],
        },
        "actor1",
      ),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(tx.collectionItem.deleteMany).not.toHaveBeenCalled();
  });
});
