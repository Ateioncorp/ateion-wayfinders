import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import type { PlatformRole } from "@/generated/prisma/client.js";
import { authorize } from "@/middlewares/authorize.js";
import { PERMISSIONS, hasPermission, type Permission } from "./permissions.js";

const allowed: Record<string, { roles: PlatformRole[]; permissions: Permission[] }> = {
  guest: { roles: [], permissions: [] },
  learner: { roles: ["learner"], permissions: [] },
  // Premium and beta are entitlements, not roles or permissions.
  premium: { roles: ["learner"], permissions: [] },
  beta: { roles: ["learner"], permissions: [] },
  editor: {
    roles: ["editor"],
    permissions: ["resource:edit", "quality:manage", "collection:manage", "pathway:manage"],
  },
  reviewer: { roles: ["reviewer"], permissions: ["resource:review"] },
  admin: {
    roles: ["admin"],
    permissions: [
      "category:manage",
      "resource:edit",
      "resource:review",
      "resource:publish",
      "report:manage",
      "quality:manage",
      "collection:manage",
      "pathway:manage",
      "waitlist:manage",
      "beta:manage",
      "analytics:view",
    ],
  },
  super_admin: { roles: ["super_admin"], permissions: [...PERMISSIONS] },
};

const runAuthorize = (roles: PlatformRole[], mfaEnabled: boolean, permission: Permission) => {
  const middleware = authorize(permission);
  const req = { user: { id: "u1", sessionId: "s1", roles, mfaEnabled } } as Request;
  const next = vi.fn() as NextFunction;
  try {
    middleware(req, {} as Response, next);
    return { allowed: true as const, next };
  } catch (error) {
    return { allowed: false as const, status: (error as { statusCode?: number }).statusCode };
  }
};

describe("permission matrix by persona", () => {
  for (const [persona, { roles, permissions }] of Object.entries(allowed)) {
    it(`${persona}: allows exactly the documented permissions`, () => {
      for (const permission of PERMISSIONS) {
        expect(hasPermission(roles, permission), `${persona} ${permission}`).toBe(
          permissions.includes(permission),
        );
      }
    });

    if (permissions.length > 0) {
      it(`${persona}: authorize needs MFA for admin tools`, () => {
        expect(runAuthorize(roles, false, permissions[0]!)).toMatchObject({
          allowed: false,
          status: 403,
        });
        expect(runAuthorize(roles, true, permissions[0]!).allowed).toBe(true);
      });
    }
  }

  it("authorize refuses guests, learners, premium and beta members on every staff permission", () => {
    for (const persona of ["guest", "learner", "premium", "beta"] as const) {
      for (const permission of PERMISSIONS) {
        expect(runAuthorize(allowed[persona]!.roles, true, permission)).toMatchObject({
          allowed: false,
          status: 403,
        });
      }
    }
  });

  it("only a super admin can edit plans or manage users", () => {
    for (const persona of ["editor", "reviewer", "admin"] as const) {
      expect(runAuthorize(allowed[persona]!.roles, true, "plan:manage")).toMatchObject({
        allowed: false,
        status: 403,
      });
      expect(runAuthorize(allowed[persona]!.roles, true, "user:manage")).toMatchObject({
        allowed: false,
        status: 403,
      });
    }
    expect(runAuthorize(["super_admin"], true, "plan:manage").allowed).toBe(true);
    expect(runAuthorize(["super_admin"], true, "user:manage").allowed).toBe(true);
  });

  it("an editor cannot publish or review, and a reviewer cannot edit", () => {
    expect(runAuthorize(["editor"], true, "resource:publish")).toMatchObject({ status: 403 });
    expect(runAuthorize(["editor"], true, "resource:review")).toMatchObject({ status: 403 });
    expect(runAuthorize(["reviewer"], true, "resource:edit")).toMatchObject({ status: 403 });
    expect(runAuthorize(["editor"], true, "resource:edit").allowed).toBe(true);
    expect(runAuthorize(["reviewer"], true, "resource:review").allowed).toBe(true);
  });

  it("a person with two roles gets both sets of permissions", () => {
    expect(hasPermission(["editor", "reviewer"], "resource:edit")).toBe(true);
    expect(hasPermission(["editor", "reviewer"], "resource:review")).toBe(true);
    expect(hasPermission(["editor", "reviewer"], "resource:publish")).toBe(false);
  });
});
