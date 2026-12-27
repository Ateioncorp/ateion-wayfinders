import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { prisma } from "@/lib/prisma.js";
import { recordAudit } from "@/lib/audit.js";
import { grantRole, isGrantableRole } from "./grantRole.js";

vi.mock("@/lib/audit.js", () => ({ recordAudit: vi.fn() }));
vi.mock("@/lib/prisma.js", () => {
  const tx = { userRole: { findUnique: vi.fn(), create: vi.fn() } };
  return {
    prisma: {
      user: { findUnique: vi.fn() },
      $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
      tx,
    },
  };
});

const tx = (prisma as unknown as { tx: { userRole: { findUnique: Mock; create: Mock } } }).tx;
const findUser = vi.mocked(prisma.user.findUnique) as unknown as Mock;

describe("grantRole", () => {
  beforeEach(() => vi.clearAllMocks());

  it("only accepts staff roles", () => {
    expect(isGrantableRole("super_admin")).toBe(true);
    expect(isGrantableRole("learner")).toBe(false);
    expect(isGrantableRole("root")).toBe(false);
  });

  it("refuses an unknown or inactive account", async () => {
    findUser.mockResolvedValueOnce(null);
    await expect(grantRole("a@b.test", "admin")).rejects.toThrow("No active account");
    findUser.mockResolvedValueOnce({ id: "u1", status: "deleted" });
    await expect(grantRole("a@b.test", "admin")).rejects.toThrow("No active account");
    expect(tx.userRole.create).not.toHaveBeenCalled();
  });

  it("grants the role and records an audit entry", async () => {
    findUser.mockResolvedValue({ id: "u1", status: "active" });
    tx.userRole.findUnique.mockResolvedValue(null);
    await expect(grantRole("a@b.test", "super_admin")).resolves.toEqual({ userId: "u1", granted: true });
    expect(tx.userRole.create).toHaveBeenCalledOnce();
    expect(recordAudit).toHaveBeenCalledOnce();
  });

  it("does nothing when the role is already held", async () => {
    findUser.mockResolvedValue({ id: "u1", status: "active" });
    tx.userRole.findUnique.mockResolvedValue({ userId: "u1" });
    await expect(grantRole("a@b.test", "admin")).resolves.toEqual({ userId: "u1", granted: false });
    expect(tx.userRole.create).not.toHaveBeenCalled();
    expect(recordAudit).not.toHaveBeenCalled();
  });
});
