export const FILTER_NAMES = [
  "q",
  "category",
  "format",
  "difficulty",
  "duration",
  "access",
  "language",
  "source",
  "tier",
  "sort",
] as const;
export type FilterName = (typeof FILTER_NAMES)[number];
export type ExploreFilters = Partial<Record<FilterName, string>> & { page: number };

/** The address bar is the only place filters live. Server and browser read it with this. */
export const readFilters = (get: (name: string) => string | null | undefined): ExploreFilters => {
  const filters: ExploreFilters = { page: Math.max(1, Math.trunc(Number(get("page"))) || 1) };
  for (const name of FILTER_NAMES) {
    const value = get(name)?.trim();
    if (value) filters[name] = value;
  }
  return filters;
};

export const explorePath = ({ page, ...filters }: Partial<ExploreFilters>) => {
  const params = new URLSearchParams();
  for (const name of FILTER_NAMES) if (filters[name]) params.set(name, filters[name]);
  if (page && page > 1) params.set("page", String(page));
  const text = params.toString();
  return text ? `/explore?${text}` : "/explore";
};

/** Searching and sorting are not narrowing, so "Clear filters" does not count them. */
export const countNarrowing = (filters: ExploreFilters) =>
  FILTER_NAMES.filter((name) => name !== "q" && name !== "sort" && filters[name]).length;
