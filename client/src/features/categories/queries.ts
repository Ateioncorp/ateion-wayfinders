import { queryOptions } from "@tanstack/react-query";
import { fetchCategories } from "./api";
import { categoryKeys } from "./keys";

/** Shared by the server prefetch and useCategories, so both use the same key. */
export const categoryTreeQuery = queryOptions({
  queryKey: categoryKeys.tree(),
  queryFn: fetchCategories,
  staleTime: 5 * 60_000,
});
