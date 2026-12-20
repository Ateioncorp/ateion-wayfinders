import { prisma } from "./prisma.js";

/** The only check for Premium access. Read on every request, so an ended plan locks at once. */
export const hasPremium = async (userId: string): Promise<boolean> => {
  const now = new Date();
  const entitlement = await prisma.entitlement.findFirst({
    where: {
      userId,
      status: "active",
      startsAt: { lte: now },
      OR: [{ endsAt: null }, { endsAt: { gt: now } }],
    },
    select: { id: true },
  });
  return entitlement !== null;
};
