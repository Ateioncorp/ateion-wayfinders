import { describe, expect, it } from "vitest";
import { createQualityLabelBody, updateQualityLabelBody } from "./quality.validators.js";

describe("quality label validators", () => {
  it("trims a name and turns an empty description into null", () => {
    const label = createQualityLabelBody.parse({ name: "  Teacher approved  ", description: "  " });
    expect(label).toEqual({ name: "Teacher approved", description: null });
  });

  it("refuses a name that is too short", () => {
    expect(createQualityLabelBody.safeParse({ name: "x" }).success).toBe(false);
  });

  it("accepts switching a label off without renaming it", () => {
    expect(updateQualityLabelBody.parse({ isActive: false })).toEqual({ isActive: false });
  });
});
