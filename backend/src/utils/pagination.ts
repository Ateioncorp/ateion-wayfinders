import { z } from "zod";

/** Spread into a list endpoint's query schema: z.object({ ...paginationQuery, search: ... }) */
export const paginationQuery = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

export const toSkipTake = ({ page, pageSize }: { page: number; pageSize: number }) => ({
  skip: (page - 1) * pageSize,
  take: pageSize,
});

export const paginated = <T>(
  items: T[],
  totalRecords: number,
  { page, pageSize }: { page: number; pageSize: number },
) => ({
  items,
  page,
  pageSize,
  totalRecords,
  totalPages: Math.ceil(totalRecords / pageSize),
});
