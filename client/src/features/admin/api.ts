import { apiClient } from "@/lib/apiClient";
import type { Paginated } from "@/types/api";
import type {
  AdminCategory,
  AdminResource,
  AdminResourceRow,
  CategoryBody,
  CategoryNode,
  ImportPreview,
  Licence,
  Report,
  ResourceBody,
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
