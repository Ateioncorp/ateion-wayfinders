import { describe, expect, it } from "vitest";
import {
  adminEntitlementListQuery,
  grantEntitlementBody,
} from "./entitlements.validators.js";

describe("entitlement validators", () => {
  it("accepts a grant with an email and plan", () => {
    const body = grantEntitlementBody.parse({
      email: "  learner@example.com ",
      planId: "11111111-1111-4111-8111-111111111111",
    });
    expect(body).toEqual({
      email: "learner@example.com",
      planId: "11111111-1111-4111-8111-111111111111",
    });
  });

  it("refuses unknown fields and a bad email", () => {
    expect(
      grantEntitlementBody.safeParse({
        email: "not-an-email",
        planId: "11111111-1111-4111-8111-111111111111",
      }).success,
    ).toBe(false);
    expect(
      grantEntitlementBody.safeParse({
        email: "a@b.test",
        planId: "11111111-1111-4111-8111-111111111111",
        status: "active",
      }).success,
    ).toBe(false);
  });

  it("treats blank query filters as absent", () => {
    expect(adminEntitlementListQuery.parse({ status: "", source: "", search: "" })).toMatchObject({
      page: 1,
      pageSize: 20,
      status: undefined,
      source: undefined,
      search: undefined,
    });
  });
});
