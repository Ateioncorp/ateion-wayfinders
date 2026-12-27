import type { ExploreFilters } from "./filters";

export const resourceKeys = {
  all: ["resources"] as const,
  list: (filters: ExploreFilters) => [...resourceKeys.all, "list", filters] as const,
  filterOptions: () => [...resourceKeys.all, "filter-options"] as const,
  handpicked: () => [...resourceKeys.all, "handpicked"] as const,
  detail: (slug: string) => [...resourceKeys.all, "detail", slug] as const,
  access: (slug: string) => [...resourceKeys.all, "access", slug] as const,
  random: () => [...resourceKeys.all, "random"] as const,
};

export const libraryKeys = {
  all: ["library"] as const,
  saved: () => [...libraryKeys.all, "saved"] as const,
  savedPage: (page: number) => [...libraryKeys.saved(), "page", page] as const,
  savedIds: () => [...libraryKeys.saved(), "ids"] as const,
  recent: () => [...libraryKeys.all, "recent"] as const,
  recentPage: (page: number, pageSize: number) =>
    [...libraryKeys.recent(), page, pageSize] as const,
  collections: () => [...libraryKeys.all, "collections"] as const,
  collection: (id: string) => [...libraryKeys.collections(), id] as const,
  progress: () => [...libraryKeys.all, "progress"] as const,
  progressPage: (page: number) => [...libraryKeys.progress(), page] as const,
  notes: () => [...libraryKeys.all, "notes"] as const,
  notesPage: (page: number) => [...libraryKeys.notes(), page] as const,
  history: () => [...libraryKeys.all, "history"] as const,
  historyPage: (page: number) => [...libraryKeys.history(), page] as const,
  goals: () => [...libraryKeys.all, "goals"] as const,
  entitlement: () => [...libraryKeys.all, "entitlement"] as const,
};
