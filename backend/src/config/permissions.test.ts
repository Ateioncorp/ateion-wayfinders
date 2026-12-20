import { describe, expect, it } from "vitest";
import type { PlatformRole } from "@/generated/prisma/client.js";
import { PERMISSIONS, hasPermission, type Permission } from "./permissions.js";

// Written out by hand on purpose: changing who can do what must also change this table.
const expected: Record<PlatformRole, Permission[]> = {
  learner: [],
  editor: ["resource:edit"],
  reviewer: ["resource:review"],
  admin: [
    "category:manage",
    "resource:edit",
    "resource:review",
    "resource:publish",
    "report:manage",
  ],
  super_admin: [
    "category:manage",
    "resource:edit",
    "resource:review",
    "resource:publish",
    "report:manage",
    "user:manage",
    "plan:manage",
  ],
};

describe("permission matrix", () => {
  for (const role of Object.keys(expected) as PlatformRole[]) {
    it.each(PERMISSIONS)(`${role}: %s`, (permission) => {
      expect(hasPermission([role], permission)).toBe(expected[role].includes(permission));
    });
  }

  it("combines the permissions of several roles", () => {
    expect(hasPermission(["learner", "editor"], "resource:edit")).toBe(true);
    expect(hasPermission(["editor", "reviewer"], "resource:publish")).toBe(false);
  });

  it("refuses a user with no roles", () => {
    expect(hasPermission([], "resource:edit")).toBe(false);
  });
});
