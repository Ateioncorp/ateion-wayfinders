import { z } from "zod";
import { LinkStatus } from "@/generated/prisma/enums.js";
import { paginationQuery } from "@/utils/pagination.js";

const optionalFilter = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

export const linkHealthQuery = z.object({
  ...paginationQuery,
  status: optionalFilter(z.enum(LinkStatus)),
});

export type LinkHealthQuery = z.infer<typeof linkHealthQuery>;
