import { recordAudit } from "@/lib/audit.js";
import { accountDeletedMail } from "@/lib/emailTemplates.js";
import { sendMail } from "@/lib/mailer.js";
import { verifyPassword } from "@/lib/password.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import type { DeleteAccountBody, UpdateAccountBody } from "./account.validators.js";

const resourceRef = { select: { title: true, slug: true } } as const;

export const accountService = {
  /** What the account page needs besides the signed-in user. */
  async get(userId: string) {
    const { passwordHash, createdAt } = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { passwordHash: true, createdAt: true },
    });
    return { hasPassword: passwordHash !== null, createdAt };
  },

  update: (userId: string, { displayName }: UpdateAccountBody) =>
    prisma.user.update({
      where: { id: userId },
      data: { displayName },
      select: { displayName: true },
    }),

  /** Everything we hold about the person, without secrets. */
  async exportData(userId: string) {
    const {
      roles,
      accounts,
      userResources,
      collections,
      waitlistEntries,
      reportsMade,
      learningGoals,
      pathwayEnrollments,
      betaFeedback,
      betaSurveyResponses,
      entitlements,
      ...profile
    } = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        email: true,
        displayName: true,
        emailVerifiedAt: true,
        adultDeclaredAt: true,
        termsAcceptedAt: true,
        termsVersion: true,
        lastLoginAt: true,
        mfaEnabledAt: true,
        createdAt: true,
        roles: { select: { role: true, grantedAt: true } },
        accounts: { select: { provider: true, createdAt: true } },
        userResources: {
          select: {
            isSaved: true,
            savedAt: true,
            lastViewedAt: true,
            status: true,
            completedAt: true,
            note: true,
            resource: resourceRef,
          },
        },
        collections: {
          where: { collectionType: "personal" },
          select: {
            title: true,
            description: true,
            createdAt: true,
            collectionItems: { select: { addedAt: true, note: true, resource: resourceRef } },
          },
        },
        waitlistEntries: {
          select: { email: true, createdAt: true, plan: { select: { name: true } } },
        },
        reportsMade: { select: { reportType: true, message: true, createdAt: true } },
        learningGoals: {
          select: {
            title: true,
            description: true,
            targetDate: true,
            status: true,
            achievedAt: true,
            createdAt: true,
          },
        },
        pathwayEnrollments: {
          select: {
            startedAt: true,
            completedAt: true,
            pathway: { select: { title: true, slug: true } },
          },
        },
        betaFeedback: { select: { kind: true, message: true, createdAt: true } },
        betaSurveyResponses: {
          select: { answers: true, createdAt: true, survey: { select: { title: true } } },
        },
        entitlements: {
          select: {
            source: true,
            status: true,
            startsAt: true,
            endsAt: true,
            plan: { select: { name: true } },
          },
        },
      },
    });
    return {
      exportedAt: new Date(),
      profile,
      roles,
      signInMethods: accounts,
      library: userResources,
      collections,
      waitlist: waitlistEntries,
      reports: reportsMade,
      goals: learningGoals,
      pathways: pathwayEnrollments,
      betaFeedback,
      surveyAnswers: betaSurveyResponses,
      premiumAccess: entitlements,
    };
  },

  /**
   * Deletes what is personal and keeps an empty row, because audit and payment records must still
   * point somewhere. The email is free to sign up again.
   */
  async remove(userId: string, body: DeleteAccountBody): Promise<void> {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true, passwordHash: true, roles: { select: { role: true } } },
    });
    const confirmed = user.passwordHash
      ? await verifyPassword(user.passwordHash, body.password ?? "")
      : body.email?.toLowerCase() === user.email.toLowerCase();
    if (!confirmed) {
      throw new ApiError(
        user.passwordHash ? "That password is not correct" : "Type your email exactly as shown",
        STATUS_CODES.BAD_REQUEST,
      );
    }

    await prisma.$transaction(async (tx) => {
      if (user.roles.some(({ role }) => role === "super_admin")) {
        const others = await tx.userRole.count({
          where: { role: "super_admin", userId: { not: userId }, user: { status: "active" } },
        });
        if (others === 0) {
          throw new ApiError(
            "You are the only super admin. Give someone else that role first.",
            STATUS_CODES.CONFLICT,
          );
        }
      }
      const mine = { where: { userId } };
      await tx.authSession.deleteMany(mine);
      await tx.authToken.deleteMany(mine);
      await tx.account.deleteMany(mine);
      await tx.mfaRecoveryCode.deleteMany(mine);
      await tx.userRole.deleteMany(mine);
      await tx.userResource.deleteMany(mine);
      await tx.userInterest.deleteMany(mine);
      await tx.pathwayEnrollment.deleteMany(mine);
      // The row below is kept, so database cascades never run: each table is cleared here.
      await tx.learningGoal.deleteMany(mine);
      await tx.resourceComment.deleteMany(mine);
      await tx.betaFeedback.deleteMany(mine);
      await tx.betaSurveyResponse.deleteMany(mine);
      // Ends access, and frees the place in a beta cohort. The record stays for the audit trail.
      await tx.entitlement.updateMany({
        where: { userId, status: "active" },
        data: { status: "revoked", revokedAt: new Date() },
      });
      await tx.collection.deleteMany({
        where: { ownerUserId: userId, collectionType: "personal" },
      });
      await tx.waitlistEntry.deleteMany({ where: { OR: [{ userId }, { email: user.email }] } });
      await tx.searchLog.updateMany({ ...mine, data: { userId: null } });
      await tx.user.update({
        where: { id: userId },
        data: {
          email: `deleted-${userId}@deleted.invalid`,
          displayName: "Deleted user",
          status: "deleted",
          deletedAt: new Date(),
          passwordHash: null,
          emailVerifiedAt: null,
          lastLoginAt: null,
          mfaSecretEncrypted: null,
          mfaEnabledAt: null,
          mfaLastUsedStep: null,
        },
      });
      await recordAudit(tx, {
        actorUserId: userId,
        action: "account.delete",
        entityType: "user",
        entityId: userId,
      });
    });
    await sendMail(accountDeletedMail(user.email));
  },
};
