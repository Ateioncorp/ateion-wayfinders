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

export const useResourceLinks = (id: string) =>
  useQuery({
    queryKey: adminKeys.resourceLinks(id),
    queryFn: () => api.fetchResourceLinks(id),
  });

export const useQualityLabels = () =>
  useQuery({ queryKey: adminKeys.qualityLabels(), queryFn: api.fetchQualityLabels });

export const useAdminCollections = () =>
  useQuery({ queryKey: adminKeys.adminCollections(), queryFn: api.fetchAdminCollections });
export const useAdminCollection = (id: string) =>
  useQuery({
    queryKey: adminKeys.adminCollection(id),
    queryFn: () => api.fetchAdminCollection(id),
  });

export const useAdminPathways = () =>
  useQuery({ queryKey: adminKeys.adminPathways(), queryFn: api.fetchAdminPathways });
export const useAdminPathway = (id: string) =>
  useQuery({
    queryKey: adminKeys.adminPathway(id),
    queryFn: () => api.fetchAdminPathway(id),
  });

export const useAdminPlans = () =>
  useQuery({ queryKey: adminKeys.plans(), queryFn: api.fetchAdminPlans });

export const useAdminEntitlements = (query: Query) =>
  useQuery({
    queryKey: adminKeys.entitlementList(query),
    queryFn: () => api.fetchAdminEntitlements(query),
    placeholderData: keepPreviousData,
  });

export const useAdminUsers = (query: Query) =>
  useQuery({
    queryKey: adminKeys.userList(query),
    queryFn: () => api.fetchAdminUsers(query),
    placeholderData: keepPreviousData,
  });

export const useAdminWaitlist = (query: Query) =>
  useQuery({
    queryKey: adminKeys.waitlistList(query),
    queryFn: () => api.fetchAdminWaitlist(query),
    placeholderData: keepPreviousData,
  });

export const useBetaCohorts = () =>
  useQuery({ queryKey: adminKeys.betaCohorts(), queryFn: api.fetchBetaCohorts });
export const useBetaMembers = (cohortId: string) =>
  useQuery({
    queryKey: adminKeys.betaMembers(cohortId),
    queryFn: () => api.fetchBetaMembers(cohortId),
  });
export const useBetaFeedback = (query: Query) =>
  useQuery({
    queryKey: adminKeys.betaFeedback(query),
    queryFn: () => api.fetchBetaFeedback(query),
    placeholderData: keepPreviousData,
  });
export const useAdminBetaSurveys = () =>
  useQuery({ queryKey: adminKeys.betaSurveys(), queryFn: api.fetchAdminBetaSurveys });
export const useBetaSurveyResults = (id: string) =>
  useQuery({
    queryKey: adminKeys.betaResults(id),
    queryFn: () => api.fetchBetaSurveyResults(id),
  });

export const useAnalytics = (days: number) =>
  useQuery({ queryKey: adminKeys.analytics(days), queryFn: () => api.fetchAnalytics(days) });
export const useZeroResults = (query: Query) =>
  useQuery({
    queryKey: adminKeys.zeroResults(query),
    queryFn: () => api.fetchZeroResultSearches(query),
    placeholderData: keepPreviousData,
  });
export const useLinkHealth = (query: Query) =>
  useQuery({
    queryKey: adminKeys.linkHealth(query),
    queryFn: () => api.fetchLinkHealth(query),
    placeholderData: keepPreviousData,
  });
