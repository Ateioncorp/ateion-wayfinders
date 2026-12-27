import { prisma } from "@/lib/prisma.js";
import { recordAudit } from "@/lib/audit.js";

export const GRANTABLE_ROLES = ["editor", "reviewer", "admin", "super_admin"] as const;
export type GrantableRole = (typeof GRANTABLE_ROLES)[number];

export const isGrantableRole = (value: string): value is GrantableRole =>
  (GRANTABLE_ROLES as readonly string[]).includes(value);

/**
 * Gives a platform role to an existing, active account. This is how the first super admin
 * is made, because no screen can do it. Run: npm run admin:grant -- you@example.com super_admin
 * The audit entry names the account itself as the actor, since no one else is signed in.
 */
export const grantRole = async (email: string, role: GrantableRole) => {
  const user = await prisma.user.findUnique({
    where: { email: email.trim() },
    select: { id: true, status: true },
  });
  if (!user || user.status !== "active") {
    throw new Error("No active account has that email. Sign up first.");
  }
  return prisma.$transaction(async (tx) => {
    const existing = await tx.userRole.findUnique({
      where: { userId_role: { userId: user.id, role } },
    });
    if (existing) return { userId: user.id, granted: false };
    await tx.userRole.create({ data: { userId: user.id, role, grantedBy: user.id } });
    await recordAudit(tx, {
      actorUserId: user.id,
      action: "role.grant",
      entityType: "user",
      entityId: user.id,
      metadata: { role, via: "admin:grant script" },
    });
    return { userId: user.id, granted: true };
  });
};
