import { beforeEach, describe, expect, it, vi } from "vitest";
import { verifyPassword } from "@/lib/password.js";
import { prisma } from "@/lib/prisma.js";
import { accountService } from "./account.service.js";

const userId = "11111111-1111-4111-8111-111111111111";

vi.mock("@/lib/mailer.js", () => ({ sendMail: vi.fn() }));
vi.mock("@/lib/audit.js", () => ({ recordAudit: vi.fn() }));
vi.mock("@/lib/password.js", () => ({ verifyPassword: vi.fn() }));
vi.mock("@/lib/prisma.js", () => {
  const table = () => ({ deleteMany: vi.fn(), updateMany: vi.fn(), count: vi.fn() });
  const tx = {
    authSession: table(),
    authToken: table(),
    account: table(),
    mfaRecoveryCode: table(),
    userRole: table(),
    userResource: table(),
    userInterest: table(),
    pathwayEnrollment: table(),
    learningGoal: table(),
    resourceComment: table(),
    betaFeedback: table(),
    betaSurveyResponse: table(),
    entitlement: table(),
    collection: table(),
    waitlistEntry: table(),
    searchLog: table(),
    user: { update: vi.fn() },
  };
  return {
    prisma: {
      user: { findUniqueOrThrow: vi.fn() },
      $transaction: vi.fn((run: (client: typeof tx) => unknown) => run(tx)),
      tx,
    },
  };
});

const tx = (prisma as unknown as { tx: Record<string, Record<string, ReturnType<typeof vi.fn>>> })
  .tx;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.user.findUniqueOrThrow).mockResolvedValue({
    email: "a@example.test",
    passwordHash: "hash",
    roles: [],
  } as never);
});

describe("accountService.remove", () => {
  it("clears every kind of personal text the person wrote, and ends their access", async () => {
    vi.mocked(verifyPassword).mockResolvedValue(true);
    await accountService.remove(userId, { password: "right" });

    for (const name of [
      "learningGoal",
      "resourceComment",
      "betaFeedback",
      "betaSurveyResponse",
      "userResource",
      "pathwayEnrollment",
    ]) {
      expect(tx[name]!.deleteMany, name).toHaveBeenCalledWith({ where: { userId } });
    }
    expect(tx.entitlement!.updateMany).toHaveBeenCalledWith({
      where: { userId, status: "active" },
      data: { status: "revoked", revokedAt: expect.any(Date) },
    });
    expect(tx.user!.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "deleted", displayName: "Deleted user" }),
      }),
    );
  });

  it("changes nothing when the password is wrong", async () => {
    vi.mocked(verifyPassword).mockResolvedValue(false);
    await expect(accountService.remove(userId, { password: "wrong" })).rejects.toThrow(
      "That password is not correct",
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe("accountService.exportData", () => {
  it("asks for the goals, feedback, survey answers and access that deletion removes", async () => {
    vi.mocked(prisma.user.findUniqueOrThrow).mockResolvedValue({
      roles: [],
      accounts: [],
      userResources: [],
      collections: [],
      waitlistEntries: [],
      reportsMade: [],
      learningGoals: [{ title: "Learn optics" }],
      pathwayEnrollments: [],
      betaFeedback: [{ message: "Hello" }],
      betaSurveyResponses: [],
      entitlements: [],
      email: "a@example.test",
    } as never);
    const data = await accountService.exportData(userId);
    expect(data.goals).toEqual([{ title: "Learn optics" }]);
    expect(data.betaFeedback).toEqual([{ message: "Hello" }]);
    const select = vi.mocked(prisma.user.findUniqueOrThrow).mock.calls[0]![0].select!;
    for (const key of ["learningGoals", "betaFeedback", "betaSurveyResponses", "entitlements"]) {
      expect(select, key).toHaveProperty(key);
    }
    expect(data).not.toHaveProperty("passwordHash");
  });
});
