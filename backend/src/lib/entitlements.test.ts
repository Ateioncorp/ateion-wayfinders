import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "./prisma.js";
import { hasPremium } from "./entitlements.js";

vi.mock("./prisma.js", () => ({
  prisma: { entitlement: { findFirst: vi.fn() } },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("hasPremium", () => {
  it("requires an active entitlement that has started and has not ended", async () => {
    vi.mocked(prisma.entitlement.findFirst).mockResolvedValue({ id: "e1" } as never);
    await expect(hasPremium("u1")).resolves.toBe(true);
    const where = vi.mocked(prisma.entitlement.findFirst).mock.calls[0]?.[0]?.where;
    expect(where).toMatchObject({
      userId: "u1",
      status: "active",
      startsAt: { lte: expect.any(Date) },
      OR: [{ endsAt: null }, { endsAt: { gt: expect.any(Date) } }],
    });
  });

  it("locks once the entitlement has expired or been revoked", async () => {
    vi.mocked(prisma.entitlement.findFirst).mockResolvedValue(null);
    await expect(hasPremium("u1")).resolves.toBe(false);
  });
});
