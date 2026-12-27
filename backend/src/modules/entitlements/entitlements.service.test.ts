import { beforeEach, describe, expect, it, vi } from "vitest";
import { entitlementService } from "./entitlements.service.js";
import { expireEntitlements } from "@/jobs/entitlementExpiry.js";
import { sendMail } from "@/lib/mailer.js";
import { prisma } from "@/lib/prisma.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: {
    entitlement: { findMany: vi.fn(), count: vi.fn(), updateMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock("@/lib/mailer.js", () => ({ sendMail: vi.fn() }));

const tx = {
  user: { findFirst: vi.fn() },
  plan: { findUnique: vi.fn() },
  entitlement: { findFirst: vi.fn(), create: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
  auditLog: { create: vi.fn() },
};

const planId = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.$transaction).mockImplementation(
    (async (fn: (client: typeof tx) => unknown) => fn(tx)) as never,
  );
});

describe("entitlementService", () => {
  it("grants Premium, records the audit event, and sends the branded email", async () => {
    tx.user.findFirst.mockResolvedValue({
      id: "u1",
      email: "learner@example.com",
      displayName: "Learner",
    });
    tx.plan.findUnique.mockResolvedValue({ id: planId, name: "Annual", isActive: true });
    tx.entitlement.findFirst.mockResolvedValue(null);
    tx.entitlement.create.mockResolvedValue({
      id: "e1",
      endsAt: new Date("2027-01-01T00:00:00Z"),
    });

    const result = await entitlementService.grant(
      { email: "learner@example.com", planId, endsAt: new Date("2027-01-01T00:00:00Z") },
      "admin1",
    );

    expect(result.id).toBe("e1");
    expect(tx.entitlement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "u1",
          planId,
          source: "admin_grant",
          grantedBy: "admin1",
        }),
      }),
    );
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: "entitlement.grant" }) }),
    );
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ subject: "Premium access added to your account" }),
    );
  });

  it("refuses a past end date before touching the database", async () => {
    await expect(
      entitlementService.grant(
        { email: "learner@example.com", planId, endsAt: new Date(Date.now() - 1000) },
        "admin1",
      ),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("refuses granting the same active plan twice", async () => {
    tx.user.findFirst.mockResolvedValue({
      id: "u1",
      email: "learner@example.com",
      displayName: "Learner",
    });
    tx.plan.findUnique.mockResolvedValue({ id: planId, name: "Annual", isActive: true });
    tx.entitlement.findFirst.mockResolvedValue({ id: "e1" });
    await expect(
      entitlementService.grant({ email: "learner@example.com", planId }, "admin1"),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(tx.entitlement.create).not.toHaveBeenCalled();
  });

  it("revokes access and only reports owned active entitlements in me()", async () => {
    tx.entitlement.findUnique.mockResolvedValue({
      id: "e1",
      status: "active",
      userId: "u1",
      planId,
    });
    tx.entitlement.update.mockResolvedValue({ id: "e1", status: "revoked" });
    await entitlementService.revoke("e1", "admin1");
    expect(tx.entitlement.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "revoked", revokedAt: expect.any(Date) }),
      }),
    );

    vi.mocked(prisma.entitlement.findMany).mockResolvedValue([
      { source: "admin_grant", startsAt: new Date(), endsAt: null, plan: { code: "annual", name: "Annual" } },
    ] as never);
    const mine = await entitlementService.me("u1");
    expect(mine.premium).toBe(true);
    expect(mine.entitlements).toHaveLength(1);
    const where = vi.mocked(prisma.entitlement.findMany).mock.calls[0]?.[0]?.where;
    expect(where).toMatchObject({ userId: "u1", status: "active" });
    expect(where).not.toHaveProperty("user");
  });
});

describe("expireEntitlements", () => {
  it("marks active entitlements past their end date as expired", async () => {
    vi.mocked(prisma.entitlement.updateMany).mockResolvedValue({ count: 3 });
    const stats = await expireEntitlements(new Date("2027-01-01T00:00:00Z"));
    expect(stats).toEqual({ expired: 3 });
    expect(prisma.entitlement.updateMany).toHaveBeenCalledWith({
      where: { status: "active", endsAt: { lte: new Date("2027-01-01T00:00:00Z") } },
      data: { status: "expired" },
    });
  });
});
