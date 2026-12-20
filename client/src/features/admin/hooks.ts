import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "./api";
import { adminKeys } from "./keys";
import type { AdminResource } from "./types";

type Query = Record<string, string | number>;

export const useResourceList = (query: Query) =>
  useQuery({
    queryKey: adminKeys.resourceList(query),
    queryFn: () => api.fetchResources(query),
    placeholderData: keepPreviousData,
  });
export const useAdminResource = (id: string) =>
  useQuery({ queryKey: adminKeys.resource(id), queryFn: () => api.fetchResource(id) });
export const useLicences = () =>
  useQuery({ queryKey: adminKeys.licences(), queryFn: api.fetchLicences, staleTime: Infinity });
export const useCategoryTree = () =>
  useQuery({ queryKey: adminKeys.categoryTree(), queryFn: api.fetchCategoryTree });
export const useAdminCategories = () =>
  useQuery({ queryKey: adminKeys.categories(), queryFn: api.fetchCategories });
export const useReports = (query: Query) =>
  useQuery({
    queryKey: adminKeys.reportList(query),
    queryFn: () => api.fetchReports(query),
    placeholderData: keepPreviousData,
  });

/** Every step on a resource answers with its new state, which replaces the one on screen. */
export const useResourceStep = <T>(mutationFn: (input: T) => Promise<AdminResource>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (resource) => {
      queryClient.setQueryData(adminKeys.resource(resource.id), resource);
      return queryClient.invalidateQueries({ queryKey: [...adminKeys.resources(), "list"] });
    },
  });
};

/** Saves, then refreshes everything under the key. */
export const useAdminChange = <T, R>(
  mutationFn: (input: T) => Promise<R>,
  queryKey: readonly unknown[],
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
};
