import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma.js";
import { betaService } from "./beta.service.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: {
    entitlement: { findFirst: vi.fn(), findMany: vi.fn() },
    betaFeedback: { create: vi.fn() },
    betaSurvey: { findMany: vi.fn(), findFirst: vi.fn() },
    betaSurveyResponse: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn() },
  },
}));

const membership = { id: "e1", betaCohortId: "c1" };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("betaService", () => {
  it("checks active beta membership with both entitlement and cohort end dates", async () => {
    vi.mocked(prisma.entitlement.findFirst).mockResolvedValue(membership as never);
    await betaService.submitFeedback("u1", { kind: "idea", message: "Add a dark mode" });
    const where = vi.mocked(prisma.entitlement.findFirst).mock.calls[0]?.[0]?.where;
    expect(where).toMatchObject({
      userId: "u1",
      status: "active",
      source: "beta_cohort",
      betaCohort: { is: { accessEndsAt: { gt: expect.any(Date) } } },
    });
    expect(vi.mocked(prisma.betaFeedback.create).mock.calls[0]?.[0]?.data).toMatchObject({
      userId: "u1",
      cohortId: "c1",
      kind: "idea",
    });
  });

  it("refuses beta feedback when the cohort has ended", async () => {
    vi.mocked(prisma.entitlement.findFirst).mockResolvedValue(null);
    await expect(
      betaService.submitFeedback("u1", { kind: "bug", message: "The link fails" }),
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(prisma.betaFeedback.create).not.toHaveBeenCalled();
  });

  it("returns beta status without internal entitlement ids", async () => {
    vi.mocked(prisma.entitlement.findMany).mockResolvedValue([
      {
        startsAt: new Date(),
        endsAt: new Date(Date.now() + 1000),
        betaCohort: { id: "c1", name: "Autumn", accessEndsAt: new Date() },
      },
    ] as never);
    const status = await betaService.status("u1");
    expect(status).toMatchObject({ isBeta: true, cohorts: [{ id: "c1", name: "Autumn" }] });
    expect(JSON.stringify(status)).not.toContain("e1");
  });

  it("lists only open active surveys with parsed questions and answered flag", async () => {
    vi.mocked(prisma.entitlement.findFirst).mockResolvedValue(membership as never);
    vi.mocked(prisma.betaSurvey.findMany).mockResolvedValue([
      {
        id: "s1",
        title: "Beta check",
        description: null,
        questions: [{ label: "Useful?", options: ["Yes", "No"] }],
        closesAt: null,
      },
      {
        id: "s2",
        title: "Other",
        description: null,
        questions: [],
        closesAt: null,
      },
    ] as never);
    vi.mocked(prisma.betaSurveyResponse.findMany).mockResolvedValue([
      { surveyId: "s1" },
    ] as never);
    const surveys = await betaService.surveys("u1");
    expect(surveys[0]).toMatchObject({ id: "s1", answered: true });
    expect(surveys[1]).toMatchObject({ id: "s2", answered: false });
  });

  it("refuses a survey answer outside the options", async () => {
    vi.mocked(prisma.entitlement.findFirst).mockResolvedValue(membership as never);
    vi.mocked(prisma.betaSurvey.findFirst).mockResolvedValue({
      id: "s1",
      questions: [{ label: "Useful?", options: ["Yes", "No"] }],
    } as never);
    await expect(betaService.respond("u1", "s1", { answers: ["Maybe"] })).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(prisma.betaSurveyResponse.create).not.toHaveBeenCalled();
  });

  it("refuses a second response to the same survey", async () => {
    vi.mocked(prisma.entitlement.findFirst).mockResolvedValue(membership as never);
    vi.mocked(prisma.betaSurvey.findFirst).mockResolvedValue({
      id: "s1",
      questions: [{ label: "Useful?", options: ["Yes", "No"] }],
    } as never);
    vi.mocked(prisma.betaSurveyResponse.findUnique).mockResolvedValue({ id: "r1" } as never);
    await expect(betaService.respond("u1", "s1", { answers: ["Yes"] })).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it("saves one response when the survey is open and the answer is valid", async () => {
    vi.mocked(prisma.entitlement.findFirst).mockResolvedValue(membership as never);
    vi.mocked(prisma.betaSurvey.findFirst).mockResolvedValue({
      id: "s1",
      questions: [{ label: "Useful?", options: ["Yes", "No"] }],
    } as never);
    vi.mocked(prisma.betaSurveyResponse.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.betaSurveyResponse.create).mockResolvedValue({
      id: "r1",
      surveyId: "s1",
      createdAt: new Date(),
    } as never);
    await betaService.respond("u1", "s1", { answers: ["Yes"] });
    expect(prisma.betaSurveyResponse.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: { surveyId: "s1", userId: "u1", answers: ["Yes"] } }),
    );
  });
});
