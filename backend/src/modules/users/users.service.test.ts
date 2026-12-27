import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma.js";
import { userAdminService } from "./users.service.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: { user: { findMany: vi.fn(), count: vi.fn() }, $transaction: vi.fn() },
}));

const tx = {
  user: { findUnique: vi.fn(), update: vi.fn() },
  userRole: { findUnique: vi.fn(), create: vi.fn(), deleteMany: vi.fn() },
  authSession: { updateMany: vi.fn() },
  mfaRecoveryCode: { deleteMany: vi.fn() },
  auditLog: { create: vi.fn() },
};

const actor = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const target = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const writes = () => [
  tx.user.update,
  tx.userRole.create,
  tx.userRole.deleteMany,
  tx.authSession.updateMany,
  tx.auditLog.create,
];

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(prisma.$transaction).mockImplementation(
    (async (fn: (client: typeof tx) => unknown) => fn(tx)) as never,
  );
});

describe("userAdminService.list", () => {
  it("hides deleted accounts and shapes the rows", async () => {
    vi.mocked(prisma.user.findMany).mockResolvedValue([
      {
        id: target,
        email: "a@example.com",
        displayName: "A",
        status: "active",
        mfaEnabledAt: new Date(),
        lastLoginAt: null,
        createdAt: new Date(),
        roles: [{ role: "learner" }, { role: "editor" }],
      },
    ] as never);
    vi.mocked(prisma.user.count).mockResolvedValue(1);

    const result = await userAdminService.list({ page: 1, pageSize: 20, role: "editor" });

    expect(vi.mocked(prisma.user.findMany).mock.calls[0]?.[0]?.where).toMatchObject({
      status: { in: ["active", "suspended"] },
      roles: { some: { role: "editor" } },
    });
    expect(result.items[0]).toMatchObject({ mfaEnabled: true, roles: ["learner", "editor"] });
    expect(result.items[0]).not.toHaveProperty("mfaEnabledAt");
  });
});

describe("userAdminService roles", () => {
  it("gives a role to an active account and records who did it", async () => {
    tx.user.findUnique.mockResolvedValue({ id: target, status: "active" });
    tx.userRole.findUnique.mockResolvedValue(null);

    await userAdminService.grantRole(target, "admin", actor);

    expect(tx.userRole.create).toHaveBeenCalledWith({
      data: { userId: target, role: "admin", grantedBy: actor },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "role.grant", entityId: target }),
    });
  });

  it("does nothing, and logs nothing, when they already hold the role", async () => {
    tx.user.findUnique.mockResolvedValue({ id: target, status: "active" });
    tx.userRole.findUnique.mockResolvedValue({ userId: target, role: "admin" });

    await userAdminService.grantRole(target, "admin", actor);

    expect(tx.userRole.create).not.toHaveBeenCalled();
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it("refuses to change the signed-in super admin's own roles", async () => {
    await expect(userAdminService.grantRole(actor, "admin", actor)).rejects.toMatchObject({
      statusCode: 400,
    });
    await expect(userAdminService.revokeRole(actor, "super_admin", actor)).rejects.toMatchObject({
      statusCode: 400,
    });
    for (const write of writes()) expect(write).not.toHaveBeenCalled();
  });

  it("refuses a role for a suspended account and a missing or deleted one", async () => {
    tx.user.findUnique.mockResolvedValue({ id: target, status: "suspended" });
    await expect(userAdminService.grantRole(target, "editor", actor)).rejects.toMatchObject({
      statusCode: 400,
    });
    tx.user.findUnique.mockResolvedValue({ id: target, status: "deleted" });
    await expect(userAdminService.grantRole(target, "editor", actor)).rejects.toMatchObject({
      statusCode: 404,
    });
    tx.user.findUnique.mockResolvedValue(null);
    await expect(userAdminService.revokeRole(target, "editor", actor)).rejects.toMatchObject({
      statusCode: 404,
    });
    for (const write of writes()) expect(write).not.toHaveBeenCalled();
  });

  it("removes a role and records it, but stays quiet when they did not hold it", async () => {
    tx.user.findUnique.mockResolvedValue({ id: target, status: "suspended" });
    tx.userRole.deleteMany.mockResolvedValue({ count: 1 });
    await userAdminService.revokeRole(target, "admin", actor);
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "role.revoke", metadata: { role: "admin" } }),
    });

    tx.auditLog.create.mockClear();
    tx.userRole.deleteMany.mockResolvedValue({ count: 0 });
    await userAdminService.revokeRole(target, "admin", actor);
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });
});

describe("userAdminService status", () => {
  it("suspends, signs the person out everywhere, and records it", async () => {
    tx.user.findUnique.mockResolvedValue({ id: target, status: "active" });

    await userAdminService.suspend(target, actor);

    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: target },
      data: { status: "suspended" },
    });
    expect(tx.authSession.updateMany).toHaveBeenCalledWith({
      where: { userId: target, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "user.suspend" }),
    });
  });

  it("refuses to suspend yourself or a deleted account", async () => {
    await expect(userAdminService.suspend(actor, actor)).rejects.toMatchObject({ statusCode: 400 });
    tx.user.findUnique.mockResolvedValue({ id: target, status: "deleted" });
    await expect(userAdminService.suspend(target, actor)).rejects.toMatchObject({ statusCode: 404 });
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it("reactivates a suspended account only", async () => {
    tx.user.findUnique.mockResolvedValue({ id: target, status: "suspended" });
    await userAdminService.reactivate(target, actor);
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: target },
      data: { status: "active" },
    });

    tx.user.update.mockClear();
    tx.user.findUnique.mockResolvedValue({ id: target, status: "deleted" });
    await expect(userAdminService.reactivate(target, actor)).rejects.toMatchObject({
      statusCode: 404,
    });
    expect(tx.user.update).not.toHaveBeenCalled();
  });
});

describe("userAdminService.resetMfa", () => {
  it("clears two-step verification and sessions, and refuses your own account", async () => {
    tx.user.findUnique.mockResolvedValue({ id: target, status: "active" });
    await userAdminService.resetMfa(target, actor);
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: target },
      data: { mfaSecretEncrypted: null, mfaEnabledAt: null, mfaLastUsedStep: null },
    });
    expect(tx.mfaRecoveryCode.deleteMany).toHaveBeenCalledWith({ where: { userId: target } });

    await expect(userAdminService.resetMfa(actor, actor)).rejects.toMatchObject({ statusCode: 400 });
  });
});
