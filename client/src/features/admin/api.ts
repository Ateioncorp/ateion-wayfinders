import { apiClient } from "@/lib/apiClient";
import type { Paginated } from "@/types/api";
import type {
  AdminBetaSurvey,
  AdminCategory,
  AdminCollectionDetail,
  AdminCollectionRow,
  AdminEntitlement,
  AdminPathwayDetail,
  AdminPathwayRow,
  AdminResource,
  AdminResourceRow,
  AdminUser,
  AnalyticsOverview,
  BetaAdminFeedback,
  BetaAdminMember,
  BetaCohortBody,
  BetaCohortRow,
  BetaSurveyBody,
  BetaSurveyResults,
  CategoryBody,
  CategoryNode,
  ImportPreview,
  Licence,
  LinkHealthRow,
  PlanAdmin,
  PlanBody,
  QualityLabel,
  Report,
  ResourceBody,
  ResourceLink,
  StaffRole,
  WaitlistAdminRow,
  ZeroResultSearch,
} from "./types";

type Query = Record<string, string | number>;

const RESOURCES = "/admin/resources";
export const fetchResources = (query: Query) =>
  apiClient.get<Paginated<AdminResourceRow>>(RESOURCES, { query });
export const fetchResource = (id: string) => apiClient.get<AdminResource>(`${RESOURCES}/${id}`);
export const createResource = (body: ResourceBody) =>
  apiClient.post<AdminResource>(RESOURCES, body);
export const updateResource = (id: string, body: ResourceBody) =>
  apiClient.patch<AdminResource>(`${RESOURCES}/${id}`, body);
export const setRights = (id: string, body: { rightsStatus: string; rightsNotes: string }) =>
  apiClient.post<AdminResource>(`${RESOURCES}/${id}/rights`, body);
export const publishResource = (id: string) =>
  apiClient.post<AdminResource>(`${RESOURCES}/${id}/publish`);
export const archiveResource = (id: string) =>
  apiClient.post<AdminResource>(`${RESOURCES}/${id}/archive`);
export const setHandpicked = (id: string, isHandpicked: boolean) =>
  isHandpicked
    ? apiClient.post<AdminResource>(`${RESOURCES}/${id}/handpicked`)
    : apiClient.delete<AdminResource>(`${RESOURCES}/${id}/handpicked`);
export const fetchLicences = () => apiClient.get<Licence[]>(`${RESOURCES}/licences`);
export const previewImport = (csv: string) =>
  apiClient.post<ImportPreview>(`${RESOURCES}/import/preview`, { csv });
export const runImport = (csv: string) =>
  apiClient.post<{ createdCount: number }>(`${RESOURCES}/import`, { csv });

export const fetchCategoryTree = () => apiClient.get<CategoryNode[]>("/categories");
export const fetchCategories = () => apiClient.get<AdminCategory[]>("/admin/categories");
export const createCategory = (body: CategoryBody) =>
  apiClient.post<AdminCategory>("/admin/categories", body);
export const updateCategory = (id: string, body: Partial<CategoryBody>) =>
  apiClient.patch<AdminCategory>(`/admin/categories/${id}`, body);
export const deleteCategory = (id: string) => apiClient.delete<null>(`/admin/categories/${id}`);

export const fetchReports = (query: Query) =>
  apiClient.get<Paginated<Report>>("/admin/reports", { query });
export const updateReport = (id: string, status: string) =>
  apiClient.patch<Report>(`/admin/reports/${id}`, { status });

// ---- Phase 2: editorial workflow, quality labels, bulk edit, resource links
export const transitionResource = (id: string, body: { toStatus: string; note?: string | null }) =>
  apiClient.post<AdminResource>(`${RESOURCES}/${id}/transition`, body);
export const setResourceQualityLabels = (id: string, labelIds: string[]) =>
  apiClient.put<AdminResource>(`${RESOURCES}/${id}/quality-labels`, { labelIds });
export const bulkEditResources = (body: {
  ids: string[];
  changes: {
    difficulty?: string;
    language?: string;
    format?: string;
    tags?: string[];
    qualityLabelIds?: string[];
  };
}) => apiClient.patch<{ updatedCount: number }>(`${RESOURCES}/bulk`, body);
export const fetchResourceLinks = (id: string) =>
  apiClient.get<ResourceLink[]>(`${RESOURCES}/${id}/links`);
export const addResourceLink = (
  id: string,
  body: { toResourceId: string; relation: "related" | "interdisciplinary"; whyText?: string | null },
) => apiClient.post<ResourceLink>(`${RESOURCES}/${id}/links`, body);
export const removeResourceLink = (id: string, linkId: string) =>
  apiClient.delete<null>(`${RESOURCES}/${id}/links/${linkId}`);

export const fetchQualityLabels = () =>
  apiClient.get<QualityLabel[]>("/admin/quality-labels");
export const createQualityLabel = (body: { name: string; description?: string | null }) =>
  apiClient.post<QualityLabel>("/admin/quality-labels", body);
export const updateQualityLabel = (
  id: string,
  body: { name?: string; description?: string | null; isActive?: boolean },
) => apiClient.patch<QualityLabel>(`/admin/quality-labels/${id}`, body);
export const deleteQualityLabel = (id: string) =>
  apiClient.delete<null>(`/admin/quality-labels/${id}`);

export const fetchAdminCollections = () =>
  apiClient.get<AdminCollectionRow[]>("/admin/collections");
export const fetchAdminCollection = (id: string) =>
  apiClient.get<AdminCollectionDetail>(`/admin/collections/${id}`);
export const createAdminCollection = (body: {
  title: string;
  slug?: string;
  description?: string | null;
  isFeatured?: boolean;
  featuredRank?: number | null;
}) => apiClient.post<AdminCollectionRow>("/admin/collections", body);
export const updateAdminCollection = (
  id: string,
  body: {
    title?: string;
    description?: string | null;
    isFeatured?: boolean;
    featuredRank?: number | null;
  },
) => apiClient.patch<AdminCollectionRow>(`/admin/collections/${id}`, body);
export const deleteAdminCollection = (id: string) =>
  apiClient.delete<null>(`/admin/collections/${id}`);
export const setAdminCollectionItems = (id: string, resourceIds: string[]) =>
  apiClient.put<AdminCollectionDetail>(`/admin/collections/${id}/items`, { resourceIds });

export const fetchAdminPathways = () =>
  apiClient.get<AdminPathwayRow[]>("/admin/pathways");
export const fetchAdminPathway = (id: string) =>
  apiClient.get<AdminPathwayDetail>(`/admin/pathways/${id}`);
export const createAdminPathway = (body: {
  title: string;
  description?: string | null;
  categoryId?: string | null;
  difficulty?: string;
}) => apiClient.post<{ id: string; slug: string }>("/admin/pathways", body);
export const updateAdminPathway = (
  id: string,
  body: {
    title?: string;
    description?: string | null;
    categoryId?: string | null;
    difficulty?: string;
  },
) => apiClient.patch<AdminPathwayDetail>(`/admin/pathways/${id}`, body);
export const deleteAdminPathway = (id: string) =>
  apiClient.delete<null>(`/admin/pathways/${id}`);
export const setAdminPathwayStages = (
  id: string,
  stages: {
    title: string;
    description?: string | null;
    items: { resourceId: string; isOptional?: boolean }[];
  }[],
) => apiClient.put<AdminPathwayDetail>(`/admin/pathways/${id}/stages`, { stages });
export const setAdminPathwayStatus = (id: string, workflowStatus: string) =>
  apiClient.patch<AdminPathwayDetail>(`/admin/pathways/${id}/status`, { workflowStatus });

export const fetchAdminPlans = () => apiClient.get<PlanAdmin[]>("/admin/plans");
export const createAdminPlan = (body: PlanBody) =>
  apiClient.post<PlanAdmin>("/admin/plans", body);
export const updateAdminPlan = (id: string, body: PlanBody) =>
  apiClient.patch<PlanAdmin>(`/admin/plans/${id}`, body);

export const fetchAdminEntitlements = (query: Query) =>
  apiClient.get<Paginated<AdminEntitlement>>("/admin/entitlements", { query });
export const grantAdminEntitlement = (body: {
  email: string;
  planId: string;
  endsAt?: string | null;
}) => apiClient.post<AdminEntitlement>("/admin/entitlements", body);
export const revokeAdminEntitlement = (id: string) =>
  apiClient.post<AdminEntitlement>(`/admin/entitlements/${id}/revoke`);

export const fetchAdminUsers = (query: Query) =>
  apiClient.get<Paginated<AdminUser>>("/admin/users", { query });
export const grantUserRole = (id: string, role: StaffRole) =>
  apiClient.post<null>(`/admin/users/${id}/roles`, { role });
export const revokeUserRole = (id: string, role: StaffRole) =>
  apiClient.delete<null>(`/admin/users/${id}/roles/${role}`);
export const suspendUser = (id: string) => apiClient.post<null>(`/admin/users/${id}/suspend`);
export const reactivateUser = (id: string) => apiClient.post<null>(`/admin/users/${id}/reactivate`);
export const resetUserMfa = (id: string) => apiClient.post<null>(`/admin/users/${id}/mfa/reset`);

export const fetchAdminWaitlist = (query: Query) =>
  apiClient.get<Paginated<WaitlistAdminRow>>("/admin/waitlist", { query });
export const inviteWaitlistEntry = (id: string) =>
  apiClient.post<WaitlistAdminRow>(`/admin/waitlist/${id}/invite`);
export const deleteWaitlistEntry = (id: string) =>
  apiClient.delete<null>(`/admin/waitlist/${id}`);

export const fetchBetaCohorts = () =>
  apiClient.get<BetaCohortRow[]>("/admin/beta/cohorts");
export const fetchBetaCohort = (id: string) =>
  apiClient.get<BetaCohortRow>(`/admin/beta/cohorts/${id}`);
export const createBetaCohort = (body: BetaCohortBody & { name: string; planId: string; accessEndsAt: string }) =>
  apiClient.post<BetaCohortRow>("/admin/beta/cohorts", body);
export const updateBetaCohort = (id: string, body: BetaCohortBody) =>
  apiClient.patch<BetaCohortRow>(`/admin/beta/cohorts/${id}`, body);
export const deleteBetaCohort = (id: string) =>
  apiClient.delete<null>(`/admin/beta/cohorts/${id}`);
export const fetchBetaMembers = (cohortId: string) =>
  apiClient.get<BetaAdminMember[]>(`/admin/beta/cohorts/${cohortId}/members`);
export const addBetaMember = (cohortId: string, email: string) =>
  apiClient.post<BetaAdminMember>(`/admin/beta/cohorts/${cohortId}/members`, { email });
export const removeBetaMember = (cohortId: string, userId: string) =>
  apiClient.delete<null>(`/admin/beta/cohorts/${cohortId}/members/${userId}`);
export const fetchBetaFeedback = (query: Query) =>
  apiClient.get<Paginated<BetaAdminFeedback>>("/admin/beta/feedback", { query });
export const fetchAdminBetaSurveys = () =>
  apiClient.get<AdminBetaSurvey[]>("/admin/beta/surveys");
export const createAdminBetaSurvey = (body: BetaSurveyBody) =>
  apiClient.post<AdminBetaSurvey>("/admin/beta/surveys", body);
export const updateAdminBetaSurvey = (id: string, body: BetaSurveyBody) =>
  apiClient.patch<AdminBetaSurvey>(`/admin/beta/surveys/${id}`, body);
export const deleteAdminBetaSurvey = (id: string) =>
  apiClient.delete<null>(`/admin/beta/surveys/${id}`);
export const fetchBetaSurveyResults = (id: string) =>
  apiClient.get<BetaSurveyResults>(`/admin/beta/surveys/${id}/results`);

export const fetchAnalytics = (days: number) =>
  apiClient.get<AnalyticsOverview>("/admin/analytics", { query: { days } });
export const fetchZeroResultSearches = (query: Query) =>
  apiClient.get<Paginated<ZeroResultSearch>>("/admin/analytics/zero-results", { query });

export const fetchLinkHealth = (query: Query) =>
  apiClient.get<Paginated<LinkHealthRow>>("/admin/link-health", { query });
