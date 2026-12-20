"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { explorePath, type ExploreFilters } from "../filters";

/** Keeps the chosen filters and starts again at page 1. */
export function SearchBox({ filters }: { filters?: ExploreFilters }) {
  const router = useRouter();
  const id = useId();
  return (
    <form
      role="search"
      action="/explore"
      className="flex max-w-2xl gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
        router.push(explorePath({ ...filters, q, page: 1 }));
      }}
    >
      <label htmlFor={id} className="sr-only">
        Search for a topic, a title or a maker
      </label>
      <div className="relative flex-1">
        <Search
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-4 my-auto size-5 text-muted-foreground"
        />
        <input
          // A new key resets the box when the address changes, for example with the back button.
          key={filters?.q ?? ""}
          id={id}
          name="q"
          type="search"
          maxLength={120}
          defaultValue={filters?.q}
          placeholder="What are you curious about?"
          className="h-14 w-full rounded-md border border-input bg-card pr-3 pl-12 text-lg text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-art-sage/40 focus-visible:outline-none"
        />
      </div>
      <Button type="submit" className="h-14">
        Search
      </Button>
    </form>
  );
}
