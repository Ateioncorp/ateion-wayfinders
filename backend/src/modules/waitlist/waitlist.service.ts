import { env } from "@/config/env.js";
import { Prisma } from "@/generated/prisma/client.js";
import { sendMail, type Mail } from "@/lib/mailer.js";
import { prisma } from "@/lib/prisma.js";
import { signWaitlistLeave, verifyWaitlistLeave } from "@/lib/tokens.js";
import { ApiError } from "@/utils/ApiError.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import type { JoinWaitlistBody } from "./waitlist.validators.js";

const publicPlan = { isActive: true, isPublic: true, pricePaise: { gt: 0 } } as const;

const joinedMail = (to: string, planName: string, token: string): Mail => ({
  to,
  subject: "You are on the ATEION Wayfinders Premium waitlist",
  text: `You joined the waitlist for ${planName}. Nothing has been charged, and joining does not commit you to anything. We will email you when Premium opens.\n\nLeave the waitlist and delete your entry: ${env.CLIENT_URL}/waitlist/leave?${new URLSearchParams({ token })}\n\nIf you did not join, use the same link to delete the entry.`,
});

const findPlan = async (code: string) => {
  const plan = await prisma.plan.findFirst({
    where: { code, ...publicPlan },
    select: { id: true, name: true },
  });
  if (!plan) throw new ApiError("Choose a plan from the list", STATUS_CODES.BAD_REQUEST);
  return plan;
};

export const waitlistService = {
  async plans() {
    const plans = await prisma.plan.findMany({
      where: publicPlan,
      select: { code: true, name: true, pricePaise: true, currency: true, features: true },
      orderBy: { pricePaise: "asc" },
    });
    return plans.map(({ features, ...plan }) => ({
      ...plan,
      months: (features as { months?: number } | null)?.months ?? null,
    }));
  },

  /**
   * Without an account. The answer is the same when the email is already there, so it does not
   * reveal who joined, and a stranger cannot change someone's choice.
   */
  async join({ email, planCode }: JoinWaitlistBody): Promise<void> {
    const plan = await findPlan(planCode);
    try {
      const { id } = await prisma.waitlistEntry.create({
        data: { email, planId: plan.id, adultDeclaredAt: new Date() },
        select: { id: true },
      });
      await sendMail(joinedMail(email, plan.name, await signWaitlistLeave(id)));
    } catch (error) {
      const isThere =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
      if (!isThere) throw error;
    }
  },

  /** Signed in, the email is confirmed, so an existing entry is theirs to change. */
  async joinAsUser(userId: string, planCode: string) {
    const plan = await findPlan(planCode);
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true, adultDeclaredAt: true },
    });
    if (!user.adultDeclaredAt) {
      throw new ApiError("The waitlist is for people who are 18 or older", STATUS_CODES.FORBIDDEN);
    }
    const before = await this.forUser(userId);
    const { id } = await prisma.waitlistEntry.upsert({
      where: { email: user.email },
      create: {
        email: user.email,
        userId,
        planId: plan.id,
        adultDeclaredAt: user.adultDeclaredAt,
      },
      update: { userId, planId: plan.id },
      select: { id: true },
    });
    if (!before) await sendMail(joinedMail(user.email, plan.name, await signWaitlistLeave(id)));
    return this.forUser(userId);
  },

  async forUser(userId: string) {
    const entry = await prisma.waitlistEntry.findFirst({
      where: { user: { id: userId } },
      select: { createdAt: true, plan: { select: { code: true, name: true } } },
    });
    return entry && { joinedAt: entry.createdAt, plan: entry.plan };
  },

  async leaveAsUser(userId: string): Promise<void> {
    const { email } = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true },
    });
    await prisma.waitlistEntry.deleteMany({ where: { OR: [{ userId }, { email }] } });
  },

  async leaveWithToken(token: string): Promise<void> {
    const id = await verifyWaitlistLeave(token);
    if (!id) throw new ApiError("This link is not valid any more", STATUS_CODES.BAD_REQUEST);
    await prisma.waitlistEntry.deleteMany({ where: { id } });
  },
};
