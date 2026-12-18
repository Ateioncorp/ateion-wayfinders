import { recordAudit } from "@/lib/audit.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";

export const userAdminService = {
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
