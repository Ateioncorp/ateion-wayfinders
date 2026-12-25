import { z } from "zod";
import { paginationQuery } from "@/utils/pagination.js";

export const analyticsQuery = z.object({
  days: z.coerce.number().int().min(1).max(90).default(30),
});

export const zeroResultQuery = z.object({ ...paginationQuery });

export type AnalyticsQuery = z.infer<typeof analyticsQuery>;
export type ZeroResultQuery = z.infer<typeof zeroResultQuery>;
