import { z } from "zod";
import { EntitlementSource, EntitlementStatus } from "@/generated/prisma/enums.js";
import { paginationQuery } from "@/utils/pagination.js";

const emptyToUndefined = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

export const adminEntitlementListQuery = z.object({
  ...paginationQuery,
  search: emptyToUndefined(z.string().trim().max(120)),
  status: emptyToUndefined(z.enum(EntitlementStatus)),
  source: emptyToUndefined(z.enum(EntitlementSource)),
  planId: emptyToUndefined(z.uuid()),
});

export const entitlementIdParams = z.object({ id: z.uuid() });

export const grantEntitlementBody = z
  .object({
    email: z
      .string()
      .trim()
      .pipe(z.email("Enter an email like name@example.com").max(254)),
    planId: z.uuid(),
    endsAt: z.coerce.date().nullable().optional(),
  })
  .strict();

export type AdminEntitlementListQuery = z.infer<typeof adminEntitlementListQuery>;
export type EntitlementIdParams = z.infer<typeof entitlementIdParams>;
export type GrantEntitlementBody = z.infer<typeof grantEntitlementBody>;
