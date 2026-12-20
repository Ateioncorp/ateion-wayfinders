import { useQuery } from "@tanstack/react-query";
import { useCurrentUser } from "@/lib/session";
import { fetchAccess } from "../api";
import type { ExploreFilters } from "../filters";
import { resourceKeys } from "../keys";
import { filterOptionsQuery, handpickedQuery, resourceListQuery, resourceQuery } from "../queries";

export const useResources = (filters: ExploreFilters) => useQuery(resourceListQuery(filters));
export const useFilterOptions = () => useQuery(filterOptionsQuery);
export const useHandpicked = () => useQuery(handpickedQuery);
export const useResource = (slug: string) => useQuery(resourceQuery(slug));

/** Asks for the link of a Premium resource. The server refuses without an entitlement. */
export const useAccess = (slug: string, isPremium: boolean) => {
  const { user } = useCurrentUser();
  return useQuery({
    queryKey: resourceKeys.access(slug),
    queryFn: () => fetchAccess(slug),
    enabled: isPremium && user !== undefined,
  });
};
