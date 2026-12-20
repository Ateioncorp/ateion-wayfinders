import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { fetchFilterOptions, fetchHandpicked, fetchResource, fetchResources } from "./api";
import type { ExploreFilters } from "./filters";
import { resourceKeys } from "./keys";

/** Shared by the server prefetch and the hooks, so both use the same keys. */
export const resourceListQuery = (filters: ExploreFilters) =>
  queryOptions({
    queryKey: resourceKeys.list(filters),
    queryFn: () => fetchResources(filters),
    placeholderData: keepPreviousData,
  });

export const filterOptionsQuery = queryOptions({
  queryKey: resourceKeys.filterOptions(),
  queryFn: fetchFilterOptions,
  staleTime: 5 * 60_000,
});

export const handpickedQuery = queryOptions({
  queryKey: resourceKeys.handpicked(),
  queryFn: fetchHandpicked,
});

export const resourceQuery = (slug: string) =>
  queryOptions({ queryKey: resourceKeys.detail(slug), queryFn: () => fetchResource(slug) });

export const NEWEST: ExploreFilters = { page: 1, sort: "newest" };
