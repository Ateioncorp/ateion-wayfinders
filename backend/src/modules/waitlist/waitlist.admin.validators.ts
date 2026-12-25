import { z } from "zod";
import { paginationQuery } from "@/utils/pagination.js";

const optionalFilter = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

export const adminWaitlistListQuery = z.object({
  ...paginationQuery,
  search: optionalFilter(z.string().trim().max(120)),
  planId: optionalFilter(z.uuid()),
  invited: optionalFilter(z.enum(["yes", "no"])),
});

export const waitlistEntryIdParams = z.object({ id: z.uuid() });

export type AdminWaitlistListQuery = z.infer<typeof adminWaitlistListQuery>;
export type WaitlistEntryIdParams = z.infer<typeof waitlistEntryIdParams>;
