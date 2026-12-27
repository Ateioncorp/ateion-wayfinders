import type { PlatformRole, Prisma } from "@/generated/prisma/client.js";
import { recordAudit } from "@/lib/audit.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { paginated, toSkipTake } from "@/utils/pagination.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import type { AdminUserListQuery } from "./users.validators.js";

const listSelect = {
  id: true,
  email: true,
  displayName: true,
  status: true,
  mfaEnabledAt: true,
  lastLoginAt: true,
  createdAt: true,
  roles: { select: { role: true } },
} satisfies Prisma.UserSelect;

type ListedUser = Prisma.UserGetPayload<{ select: typeof listSelect }>;

const present = ({ mfaEnabledAt, roles, ...user }: ListedUser) => ({
  ...user,
  mfaEnabled: mfaEnabledAt !== null,
  roles: roles.map(({ role }) => role),
});

const notYou = (what: string) =>
  new ApiError(`You cannot ${what} on your own account. Ask another super admin.`, STATUS_CODES.BAD_REQUEST);

/** Loads an account that can still be changed. Deleted accounts are anonymised and stay closed. */
const findManageable = async (tx: Prisma.TransactionClient, userId: string) => {
  const user = await tx.user.findUnique({
    where: { id: userId },
    select: { id: true, status: true },
  });
  if (!user || user.status === "deleted") {
    throw new ApiError("We could not find that account", STATUS_CODES.NOT_FOUND);
  }
  return user;
};

export const userAdminService = {
  async list(query: AdminUserListQuery) {
    const where: Prisma.UserWhereInput = {
      // Deleted accounts are anonymised, so there is nothing to manage.
      status: query.status ?? { in: ["active", "suspended"] },
      ...(query.role && { roles: { some: { role: query.role } } }),
      ...(query.search && {
        OR: [
          { email: { contains: query.search, mode: "insensitive" } },
          { displayName: { contains: query.search, mode: "insensitive" } },
        ],
      }),
    };
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: listSelect,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        ...toSkipTake(query),
      }),
      prisma.user.count({ where }),
    ]);
    return paginated(items.map(present), total, query);
  },

  async grantRole(userId: string, role: PlatformRole, actorUserId: string): Promise<void> {
    if (userId === actorUserId) throw notYou("change roles");
    await prisma.$transaction(async (tx) => {
      const user = await findManageable(tx, userId);
      if (user.status !== "active") {
        throw new ApiError("Reactivate this account before giving it a role", STATUS_CODES.BAD_REQUEST);
      }
      const existing = await tx.userRole.findUnique({ where: { userId_role: { userId, role } } });
      if (existing) return;
      await tx.userRole.create({ data: { userId, role, grantedBy: actorUserId } });
      await recordAudit(tx, {
        actorUserId,
        action: "role.grant",
        entityType: "user",
        entityId: userId,
        metadata: { role },
      });
    });
  },

  async revokeRole(userId: string, role: PlatformRole, actorUserId: string): Promise<void> {
    if (userId === actorUserId) throw notYou("change roles");
    await prisma.$transaction(async (tx) => {
      await findManageable(tx, userId);
      const { count } = await tx.userRole.deleteMany({ where: { userId, role } });
      if (count === 0) return;
      await recordAudit(tx, {
        actorUserId,
        action: "role.revoke",
        entityType: "user",
        entityId: userId,
        metadata: { role },
      });
    });
  },

  /** Suspending signs the person out everywhere, and authenticate refuses them until reactivated. */
  async suspend(userId: string, actorUserId: string): Promise<void> {
    if (userId === actorUserId) throw notYou("suspend the account");
    const now = new Date();
    await prisma.$transaction(async (tx) => {
      const user = await findManageable(tx, userId);
      if (user.status === "suspended") return;
      await tx.user.update({ where: { id: userId }, data: { status: "suspended" } });
      await tx.authSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
      await recordAudit(tx, {
        actorUserId,
        action: "user.suspend",
        entityType: "user",
        entityId: userId,
      });
    });
  },

  async reactivate(userId: string, actorUserId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const user = await findManageable(tx, userId);
      if (user.status === "active") return;
      await tx.user.update({ where: { id: userId }, data: { status: "active" } });
      await recordAudit(tx, {
        actorUserId,
        action: "user.reactivate",
        entityType: "user",
        entityId: userId,
      });
    });
  },

  /**
   * For someone who lost their authenticator and recovery codes: switches two-step verification
   * off and signs them out everywhere. Staff must set it up again before using admin tools.
   */
  async resetMfa(userId: string, actorUserId: string): Promise<void> {
    if (userId === actorUserId) {
      throw new ApiError(
        "Use one of your recovery codes, or ask another super admin",
        STATUS_CODES.BAD_REQUEST,
      );
    }
    const now = new Date();
    await prisma.$transaction(async (tx) => {
      await findManageable(tx, userId);
      await tx.user.update({
        where: { id: userId },
        data: { mfaSecretEncrypted: null, mfaEnabledAt: null, mfaLastUsedStep: null },
      });
      await tx.mfaRecoveryCode.deleteMany({ where: { userId } });
      await tx.authSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
      await recordAudit(tx, {
        actorUserId,
        action: "user.mfa_reset",
        entityType: "user",
        entityId: userId,
      });
    });
  },
};
