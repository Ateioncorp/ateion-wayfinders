"use client";

import { SelectField } from "@/components/ui/field";
import type { ExploreFilters as Filters, FilterName } from "../filters";
import { useFilterOptions } from "../hooks/useResources";
import { ACCESS, DURATIONS, FORMATS, LEVELS, languageName } from "../labels";
import type { CategoryOption } from "../types";
import { cn } from "@/lib/utils";

interface ExploreFiltersProps {
  filters: Filters;
  categories: CategoryOption[];
  onChange: (name: FilterName, value: string) => void;
  className?: string;
}

const levels = Object.entries(LEVELS).filter(([value]) => value !== "all_levels");
const access = Object.entries(ACCESS).filter(([value]) => value !== "ateion_premium");

export function ExploreFilters({ filters, categories, onChange, className }: ExploreFiltersProps) {
  const { data: options } = useFilterOptions();
  const select = (
    name: FilterName,
    label: string,
    any: string,
    choices: (readonly [string, string])[],
  ) => (
    <SelectField
      label={label}
      value={filters[name] ?? ""}
      onChange={(event) => onChange(name, event.target.value)}
    >
      <option value="">{any}</option>
      {choices.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </SelectField>
  );
  const subjects = categories.flatMap(({ slug, name, children = [] }) => [
    [slug, name] as const,
    ...children.map((child) => [child.slug, `${name}: ${child.name}`] as const),
  ]);

  return (
    <div className={cn("grid gap-4 sm:grid-cols-2", className)}>
      {select("category", "Subject", "All subjects", subjects)}
      {select(
        "format",
        "Format",
        "All formats",
        Object.entries(FORMATS).map(([value, { name }]) => [value, name]),
      )}
      {select("difficulty", "Level", "Any level", levels)}
      {select("duration", "Time it takes", "Any length", Object.entries(DURATIONS))}
      {select("access", "Cost at the source", "Any", access)}
      {select(
        "language",
        "Language",
        "Any language",
        (options?.languages ?? []).map((code) => [code, languageName(code)]),
      )}
      {select(
        "source",
        "Source",
        "Any source",
        (options?.sources ?? []).map((name) => [name, name]),
      )}
    </div>
  );
}
