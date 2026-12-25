import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma.js";
import { qualityLabelService } from "./quality.service.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: {
    qualityLabel: { findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    $transaction: vi.fn(),
  },
}));

const tx = {
  qualityLabel: { create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  auditLog: { create: vi.fn() },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.$transaction).mockImplementation((async (fn: (client: typeof tx) => unknown) => fn(tx)) as never);
});

describe("qualityLabelService", () => {
  it("creates a slug from the name and records an audit event", async () => {
    tx.qualityLabel.create.mockResolvedValue({ id: "q1", name: "Peer reviewed", slug: "peer-reviewed" });
    await qualityLabelService.create({ name: "Peer reviewed", description: null }, "actor1");
    expect(tx.qualityLabel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ name: "Peer reviewed", slug: "peer-reviewed" }),
      }),
    );
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: "quality_label.create" }) }),
    );
  });

  it("refuses a name with no letters to make a slug from", async () => {
    await expect(
      qualityLabelService.create({ name: "!!!", description: null }, "actor1"),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
