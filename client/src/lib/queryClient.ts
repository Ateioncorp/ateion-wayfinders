import { QueryClient, defaultShouldDehydrateQuery, isServer } from "@tanstack/react-query";
import { ApiRequestError } from "./apiClient";

const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        // Retrying cannot fix "not found" or "not allowed".
        retry: (failures, error) =>
          failures < 2 &&
          !(error instanceof ApiRequestError && error.status >= 400 && error.status < 500),
      },
      dehydrate: {
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) || query.state.status === "pending",
      },
    },
  });

let browserClient: QueryClient | undefined;

/** A new client per request on the server, so visitors never share data; one client in the browser. */
export const getQueryClient = () => {
  if (isServer) return makeQueryClient();
  return (browserClient ??= makeQueryClient());
};
