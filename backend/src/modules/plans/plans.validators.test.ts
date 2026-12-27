import { describe, expect, it } from "vitest";
import { createPlanBody, updatePlanBody } from "./plans.validators.js";

describe("plan validators", () => {
  it("lowercases a code and defaults currency and visibility", () => {
    expect(
      createPlanBody.parse({ code: "Annual-2027", name: "Annual", pricePaise: 49900 }),
    ).toEqual({
      code: "annual-2027",
      name: "Annual",
      pricePaise: 49900,
      currency: "INR",
      billingInterval: null,
      isPublic: true,
      isActive: true,
    });
  });

  it("refuses a code with spaces and a negative price", () => {
    expect(createPlanBody.safeParse({ code: "a b", name: "Plan", pricePaise: 1 }).success).toBe(
      false,
    );
    expect(
      createPlanBody.safeParse({ code: "basic", name: "Plan", pricePaise: -1 }).success,
    ).toBe(false);
  });

  it("requires at least one field when updating", () => {
    expect(updatePlanBody.safeParse({}).success).toBe(false);
    expect(updatePlanBody.parse({ isActive: false })).toEqual({ isActive: false });
  });
});
