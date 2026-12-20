import { apiClient } from "@/lib/apiClient";
import type { Paginated } from "@/types/api";
import type { ExploreFilters } from "./filters";
import type {
  Collection,
  CollectionDetail,
  CollectionSummary,
  FilterOptions,
  ResourceCard,
  ResourceDetail,
} from "./types";

export const fetchResources = (filters: ExploreFilters) =>
  apiClient.get<Paginated<ResourceCard>>("/resources", { query: filters });
export const fetchFilterOptions = () => apiClient.get<FilterOptions>("/resources/filters");
export const fetchHandpicked = () => apiClient.get<ResourceCard[]>("/resources/handpicked");
export const fetchResource = (slug: string) =>
  apiClient.get<ResourceDetail>(`/resources/by-slug/${encodeURIComponent(slug)}`);
export const fetchAccess = (slug: string) =>
  apiClient.get<{ externalUrl: string }>(`/resources/by-slug/${encodeURIComponent(slug)}/access`);

export const reportBrokenLink = (slug: string) =>
  apiClient.post<null>("/reports", { type: "broken_link", slug });
export const requestTopic = (message: string) =>
  apiClient.post<null>("/reports", { type: "topic_request", message });

export const fetchSaved = (page: number) =>
  apiClient.get<Paginated<ResourceCard>>("/library/saved", { query: { page, pageSize: 24 } });
export const fetchSavedIds = () => apiClient.get<string[]>("/library/saved/ids");
export const saveResource = (id: string) => apiClient.post<null>(`/library/saved/${id}`);
export const unsaveResource = (id: string) => apiClient.delete<null>(`/library/saved/${id}`);
export const fetchRecent = (page: number, pageSize = 24) =>
  apiClient.get<Paginated<ResourceCard>>("/library/recent", { query: { page, pageSize } });
export const recordView = (id: string) => apiClient.post<null>(`/library/recent/${id}`);
export const clearHistory = () => apiClient.delete<null>("/library/recent");

export const fetchCollections = () => apiClient.get<CollectionSummary[]>("/library/collections");
export const fetchCollection = (id: string) =>
  apiClient.get<CollectionDetail>(`/library/collections/${id}`);
export const createCollection = (body: { title: string }) =>
  apiClient.post<Collection>("/library/collections", body);
export const renameCollection = (id: string, title: string) =>
  apiClient.patch<Collection>(`/library/collections/${id}`, { title });
export const deleteCollection = (id: string) =>
  apiClient.delete<null>(`/library/collections/${id}`);
export const addToCollection = (id: string, resourceId: string) =>
  apiClient.post<null>(`/library/collections/${id}/items`, { resourceId });
export const removeFromCollection = (id: string, resourceId: string) =>
  apiClient.delete<null>(`/library/collections/${id}/items/${resourceId}`);
