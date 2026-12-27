import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma.js";
import { plansService } from "./plans.service.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: {
    plan: { findMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));

const tx = {
  plan: { create: vi.fn(), update: vi.fn(), findUnique: vi.fn() },
  auditLog: { create: vi.fn() },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.$transaction).mockImplementation(
    (async (fn: (client: typeof tx) => unknown) => fn(tx)) as never,
  );
});

describe("plansService", () => {
  it("lists plans with counts and no private data", async () => {
    vi.mocked(prisma.plan.findMany).mockResolvedValue([
      { id: "p1", code: "annual", name: "Annual" },
    ] as never);
    const plans = await plansService.list();
    expect(plans).toHaveLength(1);
    expect(vi.mocked(prisma.plan.findMany).mock.calls[0]?.[0]?.select).toMatchObject({
      code: true,
      _count: { select: { entitlements: true, waitlistEntries: true, betaCohorts: true } },
    });
  });

  it("creates a plan and records an audit event", async () => {
    tx.plan.create.mockResolvedValue({ id: "p1", code: "annual", name: "Annual" });
    await plansService.create(
      {
        code: "annual",
        name: "Annual",
        pricePaise: 49900,
        currency: "INR",
        billingInterval: "year",
        isPublic: true,
        isActive: true,
      },
      "actor1",
    );
    expect(tx.plan.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ code: "annual", pricePaise: 49900 }),
      }),
    );
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: "plan.create" }) }),
    );
  });

  it("refuses editing a plan that does not exist", async () => {
    tx.plan.findUnique.mockResolvedValue(null);
    await expect(plansService.update("p1", { isActive: false }, "actor1")).rejects.toMatchObject({
      statusCode: 404,
    });
    expect(tx.plan.update).not.toHaveBeenCalled();
  });
});
