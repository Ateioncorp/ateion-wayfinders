import { beforeEach, describe, expect, it, vi } from "vitest";
import { betaAdminService } from "./beta.admin.service.js";
import { sendMail } from "@/lib/mailer.js";
import { prisma } from "@/lib/prisma.js";

const mocks = vi.hoisted(() => ({
  betaCohort: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  entitlement: { count: vi.fn(), findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  user: { findFirst: vi.fn() },
  plan: { findUnique: vi.fn() },
  betaFeedback: { findMany: vi.fn(), count: vi.fn() },
  betaSurvey: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  auditLog: { create: vi.fn() },
}));

vi.mock("@/lib/prisma.js", () => ({
  prisma: mocks,
}));
vi.mock("@/lib/mailer.js", () => ({ sendMail: vi.fn() }));

// $transaction is added to the mocked prisma object in beforeEach.
const withTransaction = prisma as unknown as { $transaction: ReturnType<typeof vi.fn> };

const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
const past = new Date(Date.now() - 60 * 1000);
const planId = "11111111-1111-4111-8111-111111111111";
const cohortId = "22222222-2222-4222-8222-222222222222";

const mockCohortDetail = () =>
  mocks.betaCohort.findUnique.mockResolvedValue({
    id: cohortId,
    name: "Autumn",
    accessEndsAt: future,
    maxMembers: 10,
    createdAt: new Date(),
    plan: { id: planId, code: "annual", name: "Annual" },
    entitlements: [{ id: "e1" }],
  });

beforeEach(() => {
  vi.clearAllMocks();
  withTransaction.$transaction = vi.fn(async (fn: (client: typeof mocks) => unknown) => fn(mocks));
});

describe("betaAdminService", () => {
  it("refuses creating a cohort that has already ended", async () => {
    await expect(
      betaAdminService.createCohort(
        { name: "Old", planId, accessEndsAt: past },
        "admin1",
      ),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(mocks.betaCohort.create).not.toHaveBeenCalled();
  });

  it("creates a cohort with its plan and audit event", async () => {
    mocks.plan.findUnique.mockResolvedValue({ id: planId, isActive: true });
    mocks.betaCohort.create.mockResolvedValue({ id: cohortId });
    mockCohortDetail();
    const cohort = await betaAdminService.createCohort(
      { name: "Autumn", planId, accessEndsAt: future, maxMembers: 10 },
      "admin1",
    );
    expect(cohort).toMatchObject({ id: cohortId, memberCount: 1 });
    expect(mocks.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: "beta_cohort.create" }) }),
    );
  });

  it("refuses adding a member to an ended cohort", async () => {
    mocks.betaCohort.findUnique.mockResolvedValue({
      id: cohortId,
      name: "Old",
      planId,
      accessEndsAt: past,
      maxMembers: null,
    });
    await expect(
      betaAdminService.addMember(cohortId, { email: "learner@example.com" }, "admin1"),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(mocks.entitlement.create).not.toHaveBeenCalled();
  });

  it("refuses adding a member when the cohort is full", async () => {
    mocks.betaCohort.findUnique.mockResolvedValue({
      id: cohortId,
      name: "Autumn",
      planId,
      accessEndsAt: future,
      maxMembers: 2,
    });
    mocks.user.findFirst.mockResolvedValue({
      id: "u1",
      email: "learner@example.com",
      displayName: "Learner",
    });
    mocks.entitlement.findFirst.mockResolvedValue(null);
    mocks.entitlement.count.mockResolvedValue(2);
    await expect(
      betaAdminService.addMember(cohortId, { email: "learner@example.com" }, "admin1"),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it("adds a member with a cohort-bound entitlement and sends the branded welcome", async () => {
    mocks.betaCohort.findUnique.mockResolvedValue({
      id: cohortId,
      name: "Autumn",
      planId,
      accessEndsAt: future,
      maxMembers: 2,
    });
    mocks.user.findFirst.mockResolvedValue({
      id: "u1",
      email: "learner@example.com",
      displayName: "Learner",
    });
    mocks.entitlement.findFirst.mockResolvedValue(null);
    mocks.entitlement.count.mockResolvedValue(1);
    mocks.entitlement.create.mockResolvedValue({ id: "e2", status: "active" });
    const member = await betaAdminService.addMember(
      cohortId,
      { email: "learner@example.com" },
      "admin1",
    );
    expect(member.id).toBe("e2");
    expect(mocks.entitlement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          source: "beta_cohort",
          betaCohortId: cohortId,
          endsAt: future,
        }),
      }),
    );
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ subject: "Welcome to the ATEION Wayfinders beta" }),
    );
  });

  it("deleting a cohort ends linked entitlements cleanly", async () => {
    mocks.betaCohort.findUnique.mockResolvedValue({ id: cohortId });
    mocks.entitlement.updateMany.mockResolvedValue({ count: 2 });
    await betaAdminService.deleteCohort(cohortId, "admin1");
    expect(mocks.entitlement.updateMany).toHaveBeenCalledWith({
      where: { betaCohortId: cohortId, status: "active" },
      data: { status: "expired" },
    });
    expect(mocks.betaCohort.delete).toHaveBeenCalledWith({ where: { id: cohortId } });
  });

  it("removing a member revokes only their active cohort entitlement", async () => {
    mocks.entitlement.findFirst.mockResolvedValue({ id: "e2" });
    await betaAdminService.removeMember(cohortId, "u1", "admin1");
    expect(mocks.entitlement.update).toHaveBeenCalledWith({
      where: { id: "e2" },
      data: { status: "revoked", revokedAt: expect.any(Date) },
    });
  });

  it("creates a survey and validates its questions", async () => {
    mocks.betaSurvey.create.mockResolvedValue({ id: "s1" });
    await betaAdminService.createSurvey(
      {
        title: "Beta check",
        description: null,
        questions: [{ label: "Useful?", options: ["Yes", "No"] }],
        isActive: true,
        closesAt: null,
      },
      "admin1",
    );
    expect(mocks.betaSurvey.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          questions: [{ label: "Useful?", options: ["Yes", "No"] }],
        }),
      }),
    );
  });

  it("returns aggregate survey counts only", async () => {
    mocks.betaSurvey.findUnique.mockResolvedValue({
      id: "s1",
      title: "Beta check",
      questions: [{ label: "Useful?", options: ["Yes", "No"] }],
      responses: [{ answers: ["Yes"] }, { answers: ["No"] }, { answers: ["Yes"] }],
    });
    const result = await betaAdminService.surveyResults("s1");
    expect(result.survey.responseCount).toBe(3);
    expect(result.questions[0]?.options).toEqual([
      { option: "Yes", count: 2 },
      { option: "No", count: 1 },
    ]);
    expect(JSON.stringify(result)).not.toContain("u1");
  });

  it("lists feedback without exposing email addresses", async () => {
    mocks.betaFeedback.findMany.mockResolvedValue([
      { id: "f1", kind: "idea", message: "Nice", createdAt: new Date(), cohort: null },
    ] as never);
    mocks.betaFeedback.count.mockResolvedValue(1);
    await betaAdminService.listFeedback({ page: 1, pageSize: 20 });
    const select = mocks.betaFeedback.findMany.mock.calls[0]?.[0]?.select;
    expect(select).not.toHaveProperty("user");
    expect(JSON.stringify(select)).not.toContain("email");
  });
});
