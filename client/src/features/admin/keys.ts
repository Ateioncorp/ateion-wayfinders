export const adminKeys = {
  all: ["admin"] as const,
  resources: () => [...adminKeys.all, "resources"] as const,
  resourceList: (query: object) => [...adminKeys.resources(), "list", query] as const,
  resource: (id: string) => [...adminKeys.resources(), "one", id] as const,
  licences: () => [...adminKeys.all, "licences"] as const,
  categories: () => [...adminKeys.all, "categories"] as const,
  categoryTree: () => [...adminKeys.categories(), "tree"] as const,
  reports: () => [...adminKeys.all, "reports"] as const,
  reportList: (query: object) => [...adminKeys.reports(), query] as const,
};
