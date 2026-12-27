import { describe, expect, it } from "vitest";
import {
  bulkEditBody,
  resourceLinkBody,
  setQualityLabelsBody,
  workflowTransitionBody,
} from "./resources.validators.js";

const id = "11111111-1111-4111-8111-111111111111";
const id2 = "22222222-2222-4222-8222-222222222222";

describe("Phase 2 resource validators", () => {
  it("accepts known workflow transitions and refuses unknown statuses", () => {
    expect(workflowTransitionBody.parse({ toStatus: "rights_check" })).toEqual({
      toStatus: "rights_check",
    });
    expect(workflowTransitionBody.safeParse({ toStatus: "live" }).success).toBe(false);
  });

  it("allows an empty quality label set", () => {
    expect(setQualityLabelsBody.parse({ labelIds: [] })).toEqual({ labelIds: [] });
    expect(setQualityLabelsBody.safeParse({ labelIds: ["bad"] }).success).toBe(false);
  });

  it("requires a change and at least one resource for bulk edit", () => {
    expect(bulkEditBody.safeParse({ ids: [id], changes: {} }).success).toBe(false);
    expect(bulkEditBody.safeParse({ ids: [], changes: { format: "video" } }).success).toBe(false);
    expect(
      bulkEditBody.parse({ ids: [id], changes: { format: "video", tags: ["algebra"] } }),
    ).toMatchObject({ changes: { format: "video", tags: ["algebra"] } });
  });

  it("requires a reason on an interdisciplinary link", () => {
    expect(resourceLinkBody.safeParse({ toResourceId: id2, relation: "interdisciplinary" }).success).toBe(
      false,
    );
    expect(
      resourceLinkBody.safeParse({ toResourceId: id2, relation: "interdisciplinary", whyText: "x" })
        .success,
    ).toBe(false);
    expect(
      resourceLinkBody.parse({
        toResourceId: id2,
        relation: "interdisciplinary",
        whyText: "Uses statistics in films",
      }),
    ).toMatchObject({ relation: "interdisciplinary", whyText: "Uses statistics in films" });
    expect(resourceLinkBody.parse({ toResourceId: id2 }).relation).toBe("related");
  });
});
