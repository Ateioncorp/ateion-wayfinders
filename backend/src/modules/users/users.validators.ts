import { z } from "zod";
import { paginationQuery } from "@/utils/pagination.js";

const emptyToUndefined = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

/** Every platform role except learner, which everyone has and nobody can remove. */
export const STAFF_ROLES = ["editor", "reviewer", "admin", "super_admin"] as const;

export const userIdParams = z.object({ id: z.uuid() });
export const userRoleParams = z.object({ id: z.uuid(), role: z.enum(STAFF_ROLES) });

export const adminUserListQuery = z.object({
  ...paginationQuery,
  search: emptyToUndefined(z.string().trim().max(120)),
  role: emptyToUndefined(z.enum(["learner", ...STAFF_ROLES])),
  status: emptyToUndefined(z.enum(["active", "suspended"])),
});

export const grantRoleBody = z.object({ role: z.enum(STAFF_ROLES) }).strict();

export type UserIdParams = z.infer<typeof userIdParams>;
export type UserRoleParams = z.infer<typeof userRoleParams>;
export type AdminUserListQuery = z.infer<typeof adminUserListQuery>;
export type GrantRoleBody = z.infer<typeof grantRoleBody>;
