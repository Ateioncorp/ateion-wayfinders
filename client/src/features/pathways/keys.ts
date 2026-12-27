export const pathwayKeys = {
  all: ["pathways"] as const,
  list: () => [...pathwayKeys.all, "list"] as const,
  detail: (slug: string) => [...pathwayKeys.all, "detail", slug] as const,
  progress: (slug: string) => [...pathwayKeys.all, "progress", slug] as const,
  mine: () => [...pathwayKeys.all, "mine"] as const,
};
