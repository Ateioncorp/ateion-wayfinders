"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { ResourceCard as Card } from "../types";
import { ResourceCard } from "./ResourceCard";

interface ShelfProps {
  title: string;
  /** What this shelf is, in a few plain words. */
  note: string;
  seeAll: string;
  items: Card[] | undefined;
}

const arrow =
  "hidden size-11 cursor-pointer place-items-center rounded-full border border-input bg-card transition-colors hover:bg-accent focus-visible:outline-ring md:grid";

/** One row of resources that scrolls sideways, and snaps card by card. */
export function Shelf({ title, note, seeAll, items }: ShelfProps) {
  const track = useRef<HTMLUListElement>(null);
  if (items && items.length === 0) return null;

  const slide = (direction: 1 | -1) => {
    const element = track.current;
    if (!element) return;
    element.scrollBy({ left: direction * element.clientWidth * 0.85, behavior: "smooth" });
  };

  return (
    <section aria-label={title}>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl">{title}</h2>
          <p className="mt-1 text-muted-foreground">{note}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={seeAll}
            className="mr-2 py-2 font-semibold text-primary underline decoration-art-clay/50 decoration-2 underline-offset-4 hover:decoration-art-clay"
          >
            See all
          </Link>
          <button type="button" onClick={() => slide(-1)} className={arrow}>
            <ChevronLeft aria-hidden className="size-5" />
            <span className="sr-only">Scroll {title} back</span>
          </button>
          <button type="button" onClick={() => slide(1)} className={arrow}>
            <ChevronRight aria-hidden className="size-5" />
            <span className="sr-only">Scroll {title} forward</span>
          </button>
        </div>
      </div>
      <ul
        ref={track}
        className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 [scrollbar-width:thin] sm:-mx-6 sm:px-6 lg:-mx-12 lg:px-12"
      >
        {items
          ? items.slice(0, 10).map((resource) => (
              <li key={resource.id} className="w-[16.5rem] shrink-0 snap-start sm:w-[19rem]">
                <ResourceCard resource={resource} />
              </li>
            ))
          : Array.from({ length: 4 }, (_, index) => (
              <li key={index} className="w-[16.5rem] shrink-0 sm:w-[19rem]" aria-hidden>
                <Skeleton className="aspect-[16/9] w-full rounded-xl" />
                <Skeleton className="mt-4 h-6 w-4/5" />
                <Skeleton className="mt-2 h-4 w-2/5" />
              </li>
            ))}
      </ul>
    </section>
  );
}
