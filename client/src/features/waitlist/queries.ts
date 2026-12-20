import { queryOptions } from "@tanstack/react-query";
import { fetchPlans } from "./api";
import { waitlistKeys } from "./keys";

/** Also used by the page on the server, so no hooks in this file. */
export const plansQuery = queryOptions({
  queryKey: waitlistKeys.plans(),
  queryFn: fetchPlans,
  staleTime: 5 * 60_000,
});
