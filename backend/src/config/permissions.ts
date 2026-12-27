import type { PlatformRole } from "@/generated/prisma/client.js";

/**
 * The single place that says what each platform role can do. A user may hold several roles.
 * Premium access is NOT a permission: it comes from entitlements.
 * Institution roles (student, teacher, institution_admin) are scoped to one institution and are
 * checked separately, always together with the institution id.
 */
export const PERMISSIONS = [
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
  "user:manage",
  "plan:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<PlatformRole, readonly Permission[]> = {
  learner: [],
  editor: ["resource:edit", "quality:manage", "collection:manage", "pathway:manage"],
  reviewer: ["resource:review"],
  admin: [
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
  super_admin: PERMISSIONS,
};

/** Sent to the client, which uses it only to decide what to show. */
export const permissionsOf = (roles: readonly PlatformRole[]): Permission[] =>
  PERMISSIONS.filter((permission) => hasPermission(roles, permission));

/** Anyone with at least one permission. Staff must keep two-step verification on. */
export const isStaff = (roles: readonly PlatformRole[]): boolean =>
  roles.some((role) => ROLE_PERMISSIONS[role].length > 0);

export const hasPermission = (roles: readonly PlatformRole[], permission: Permission): boolean =>
  roles.some((role) => ROLE_PERMISSIONS[role].includes(permission));
