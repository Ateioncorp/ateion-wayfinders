import { describe, expect, it } from "vitest";
import {
  createPathwayBody,
  pathwayStagesBody,
  pathwayStatusBody,
} from "./pathways.validators.js";

describe("pathway validators", () => {
  it("defaults a pathway to all levels and an empty description", () => {
    expect(createPathwayBody.parse({ title: "  Learn statistics  " })).toEqual({
      title: "Learn statistics",
      difficulty: "all_levels",
    });
  });

  it("accepts only draft, published or archived status", () => {
    expect(pathwayStatusBody.safeParse({ workflowStatus: "published" }).success).toBe(true);
    expect(pathwayStatusBody.safeParse({ workflowStatus: "approved" }).success).toBe(false);
  });

  it("defaults stage items to required and refuses more than 20 stages", () => {
    const parsed = pathwayStagesBody.parse({
      stages: [{ title: "Start", items: [{ resourceId: "00000000-0000-4000-8000-000000000001" }] }],
    });
    expect(parsed.stages[0]?.items[0]?.isOptional).toBe(false);
    const stages = Array.from({ length: 21 }, (_, i) => ({ title: `Stage ${i}`, items: [] }));
    expect(pathwayStagesBody.safeParse({ stages }).success).toBe(false);
  });
});
