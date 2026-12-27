import { describe, expect, it } from "vitest";
import { adminUserListQuery, grantRoleBody, userRoleParams } from "./users.validators.js";

const id = "11111111-1111-4111-8111-111111111111";

describe("user admin validators", () => {
  it("accepts the four staff roles", () => {
    for (const role of ["editor", "reviewer", "admin", "super_admin"]) {
      expect(grantRoleBody.safeParse({ role }).success).toBe(true);
    }
  });

  it("refuses learner, unknown roles and extra fields", () => {
    expect(grantRoleBody.safeParse({ role: "learner" }).success).toBe(false);
    expect(grantRoleBody.safeParse({ role: "owner" }).success).toBe(false);
    expect(grantRoleBody.safeParse({ role: "admin", userId: id }).success).toBe(false);
    expect(userRoleParams.safeParse({ id, role: "learner" }).success).toBe(false);
  });

  it("treats blank filters as absent and refuses the deleted status", () => {
    expect(adminUserListQuery.parse({ search: "", role: "", status: "" })).toMatchObject({
      page: 1,
      pageSize: 20,
      search: undefined,
      role: undefined,
      status: undefined,
    });
    expect(adminUserListQuery.safeParse({ status: "deleted" }).success).toBe(false);
  });
});
