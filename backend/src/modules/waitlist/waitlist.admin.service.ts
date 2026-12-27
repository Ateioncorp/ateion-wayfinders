import type { Prisma } from "@/generated/prisma/client.js";
import { recordAudit } from "@/lib/audit.js";
import { sendMail } from "@/lib/mailer.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { paginated, toSkipTake } from "@/utils/pagination.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { waitlistInviteMail } from "./waitlist.emails.js";
import type { AdminWaitlistListQuery } from "./waitlist.admin.validators.js";

const fields = {
  id: true,
  email: true,
  createdAt: true,
  invitedAt: true,
  plan: { select: { id: true, code: true, name: true } },
  user: { select: { id: true, displayName: true } },
} satisfies Prisma.WaitlistEntrySelect;

const notFound = () => new ApiError("We could not find that waitlist entry", STATUS_CODES.NOT_FOUND);

export const waitlistAdminService = {
  async list(query: AdminWaitlistListQuery) {
    const where: Prisma.WaitlistEntryWhereInput = {
      ...(query.planId && { planId: query.planId }),
      ...(query.invited === "yes" && { invitedAt: { not: null } }),
      ...(query.invited === "no" && { invitedAt: null }),
      ...(query.search && { email: { contains: query.search, mode: "insensitive" } }),
    };
    const [items, total] = await Promise.all([
      prisma.waitlistEntry.findMany({
        where,
        select: fields,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        ...toSkipTake(query),
      }),
      prisma.waitlistEntry.count({ where }),
    ]);
    return paginated(items, total, query);
  },

  /** Marks the entry invited and sends the branded invitation once. */
  async invite(id: string, actorUserId: string) {
    const entry = await prisma.$transaction(async (tx) => {
      const before = await tx.waitlistEntry.findUnique({
        where: { id },
        select: {
          id: true,
          email: true,
          invitedAt: true,
          plan: { select: { name: true } },
        },
      });
      if (!before) throw notFound();
      if (before.invitedAt) {
        throw new ApiError("This person was already invited", STATUS_CODES.CONFLICT);
      }
      const updated = await tx.waitlistEntry.update({
        where: { id },
        data: { invitedAt: new Date() },
        select: fields,
      });
      await recordAudit(tx, {
        actorUserId,
        action: "waitlist.invite",
        entityType: "waitlist_entry",
        entityId: id,
      });
      return { updated, email: before.email, planName: before.plan.name };
    });
    await sendMail(waitlistInviteMail(entry.email, entry.planName));
    return entry.updated;
  },

  remove: (id: string, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.waitlistEntry.findUnique({ where: { id }, select: { id: true } });
      if (!before) throw notFound();
      await tx.waitlistEntry.delete({ where: { id } });
      await recordAudit(tx, {
        actorUserId,
        action: "waitlist.remove",
        entityType: "waitlist_entry",
        entityId: id,
      });
      return null;
    }),
};
