"use client";

import { SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/field";
import { countNarrowing, type ExploreFilters, type FilterName } from "../filters";
import type { CategoryOption } from "../types";
import { ExploreFilters as Filters } from "./ExploreFilters";

interface FilterMenuProps {
  filters: ExploreFilters;
  categories: CategoryOption[];
  onChange: (name: FilterName, value: string) => void;
  onClear: () => void;
}

/** Every filter and the order, behind one button. Each choice applies at once. */
export function FilterMenu({ filters, categories, onChange, onClear }: FilterMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const count = countNarrowing(filters);

  useEffect(() => {
    if (!isOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  return (
    <div ref={box} className="relative">
      <Button
        ref={button}
        variant="outline"
        aria-expanded={isOpen}
        aria-controls="filter-panel"
        onClick={() => setIsOpen(!isOpen)}
      >
        <SlidersHorizontal aria-hidden className="size-4" />
        Filters{count > 0 && ` (${count})`}
      </Button>
      {isOpen && (
        <div
          id="filter-panel"
          role="group"
          aria-label="Filters"
          className="absolute top-full left-0 z-30 mt-2 max-h-[70vh] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border bg-popover p-5 text-popover-foreground shadow-xl lg:right-0 lg:left-auto"
        >
          <Filters filters={filters} categories={categories} onChange={onChange} />
          <div className="mt-4">
            <SelectField
              label="Order"
              value={filters.sort ?? (filters.q ? "relevance" : "newest")}
              onChange={(event) => onChange("sort", event.target.value)}
            >
              {filters.q && <option value="relevance">Best match</option>}
              <option value="newest">Newest</option>
              <option value="title">A to Z</option>
            </SelectField>
          </div>
          <div className="mt-5 flex justify-end gap-3">
            {count > 0 && (
              <Button variant="ghost" size="sm" onClick={onClear}>
                Clear filters
              </Button>
            )}
            <Button size="sm" onClick={() => setIsOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
