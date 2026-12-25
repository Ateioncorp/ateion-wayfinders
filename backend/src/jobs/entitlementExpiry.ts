import { prisma } from "@/lib/prisma.js";

/**
 * An entitlement whose end date has passed locks at once in hasPremium. This job records that
 * state in the row, so reports and the access list show it as expired. Run it daily.
 */
export const expireEntitlements = async (now = new Date()) => {
  const { count } = await prisma.entitlement.updateMany({
    where: { status: "active", endsAt: { lte: now } },
    data: { status: "expired" },
  });
  return { expired: count };
};
