import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ResourceCard as Card } from "../types";
import { ResourceCard } from "./ResourceCard";

const grid = "grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3";

export function ResourceGrid({ items, className }: { items: Card[]; className?: string }) {
  return (
    <ul className={cn(grid, className)}>
      {items.map((resource) => (
        <li key={resource.id}>
          <ResourceCard resource={resource} />
        </li>
      ))}
    </ul>
  );
}

export function ResourceGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div role="status" className={grid}>
      <span className="sr-only">Loading resources</span>
      {Array.from({ length: count }, (_, index) => (
        <div key={index}>
          <Skeleton className="aspect-[16/9] w-full rounded-xl" />
          <Skeleton className="mt-4 h-6 w-4/5" />
          <Skeleton className="mt-2 h-4 w-2/5" />
        </div>
      ))}
    </div>
  );
}
