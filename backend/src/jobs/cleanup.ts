import { prisma } from "@/lib/prisma.js";

const DAY = 24 * 60 * 60 * 1000;

/**
 * Deletes what is only needed for a while. Run it once a day: npm run jobs:cleanup
 * The privacy policy promises these limits, so change both together.
 */
export const cleanup = async (now = Date.now()) => {
  const before = (days: number) => new Date(now - days * DAY);
  const [searches, limits, tokens, sessions] = await prisma.$transaction([
    prisma.searchLog.deleteMany({ where: { createdAt: { lt: before(90) } } }),
    prisma.rateLimitHit.deleteMany({ where: { windowStart: { lt: before(1) } } }),
    prisma.authToken.deleteMany({ where: { expiresAt: { lt: before(1) } } }),
    prisma.authSession.deleteMany({ where: { expiresAt: { lt: before(1) } } }),
  ]);
  return {
    searches: searches.count,
    limits: limits.count,
    tokens: tokens.count,
    sessions: sessions.count,
  };
};
