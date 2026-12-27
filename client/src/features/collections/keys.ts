export const curatedCollectionKeys = {
  all: ["curated-collections"] as const,
  list: () => [...curatedCollectionKeys.all, "list"] as const,
  detail: (slug: string) => [...curatedCollectionKeys.all, "detail", slug] as const,
};
