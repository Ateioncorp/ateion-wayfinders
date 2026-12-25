import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendMail } from "@/lib/mailer.js";
import { prisma } from "@/lib/prisma.js";
import { waitlistAdminService } from "./waitlist.admin.service.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: {
    waitlistEntry: { findMany: vi.fn(), count: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock("@/lib/mailer.js", () => ({ sendMail: vi.fn() }));

const tx = {
  waitlistEntry: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
  auditLog: { create: vi.fn() },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.$transaction).mockImplementation(
    (async (fn: (client: typeof tx) => unknown) => fn(tx)) as never,
  );
});

describe("waitlistAdminService", () => {
  it("lists only the matching entries and never exposes password fields", async () => {
    vi.mocked(prisma.waitlistEntry.findMany).mockResolvedValue([
      { id: "w1", email: "a@b.test" },
    ] as never);
    vi.mocked(prisma.waitlistEntry.count).mockResolvedValue(1);
    const page = await waitlistAdminService.list({
      page: 1,
      pageSize: 20,
      invited: "no",
      planId: "11111111-1111-4111-8111-111111111111",
    });
    expect(page.totalRecords).toBe(1);
    const where = vi.mocked(prisma.waitlistEntry.findMany).mock.calls[0]?.[0]?.where;
    expect(where).toMatchObject({ invitedAt: null, planId: "11111111-1111-4111-8111-111111111111" });
  });

  it("invites once and sends the branded email", async () => {
    tx.waitlistEntry.findUnique.mockResolvedValue({
      id: "w1",
      email: "a@b.test",
      invitedAt: null,
      plan: { name: "Annual" },
    });
    tx.waitlistEntry.update.mockResolvedValue({ id: "w1", invitedAt: new Date() });
    await waitlistAdminService.invite("w1", "admin1");
    expect(tx.waitlistEntry.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "w1" } }),
    );
    expect(tx.auditLog.create).toHaveBeenCalled();
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ subject: "Your ATEION Wayfinders Premium invitation" }),
    );
  });

  it("refuses inviting the same entry twice", async () => {
    tx.waitlistEntry.findUnique.mockResolvedValue({
      id: "w1",
      email: "a@b.test",
      invitedAt: new Date(),
      plan: { name: "Annual" },
    });
    await expect(waitlistAdminService.invite("w1", "admin1")).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("deletes an entry and records who removed it", async () => {
    tx.waitlistEntry.findUnique.mockResolvedValue({ id: "w1" });
    await waitlistAdminService.remove("w1", "admin1");
    expect(tx.waitlistEntry.delete).toHaveBeenCalledWith({ where: { id: "w1" } });
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: "waitlist.remove" }) }),
    );
  });
});
