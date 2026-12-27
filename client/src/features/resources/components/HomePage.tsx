"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { pageWidth } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCurrentUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { explorePath } from "../filters";
import { useRecent } from "../hooks/useLibrary";
import { useHandpicked, useResources } from "../hooks/useResources";
import { NEWEST } from "../queries";
import type { CategoryOption, ResourceCard } from "../types";
import { ResourceGrid, ResourceGridSkeleton } from "./ResourceGrid";
import { RandomButton } from "./RandomButton";
import { SearchBox } from "./SearchBox";

function Row({ title, items, more }: { title: string; items: ResourceCard[]; more?: ReactNode }) {
  if (items.length === 0) return null;
  return (
    <section aria-label={title}>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-3xl sm:text-4xl">{title}</h2>
        {more}
      </div>
      <ResourceGrid items={items} />
    </section>
  );
}

export function HomePage({ categories }: { categories: CategoryOption[] }) {
  const { user } = useCurrentUser();
  const { data: recent } = useRecent(1, 3);
  const { data: handpicked = [] } = useHandpicked();
  const newest = useResources(NEWEST);
  const link = (href: string, text: string) => (
    <Link href={href} className={buttonVariants({ variant: "outline", size: "sm" })}>
      {text}
    </Link>
  );

  return (
    <>
      <div className="starry bg-night text-night-foreground">
        <div className={cn(pageWidth, "sm:py-20")}>
          <h1 className="max-w-4xl text-4xl leading-tight break-words sm:text-6xl">
            {user ? `Where to today, ${user.displayName}?` : "Where to today?"}
          </h1>
          <div className="mt-8">
            <SearchBox />
          </div>
          <RandomButton className="mt-4" />
        </div>
      </div>
      <div className={cn(pageWidth, "space-y-20")}>
        <Row
          title="Continue exploring"
          items={recent?.items ?? []}
          more={link("/library?tab=history", "Your history")}
        />
        <Row title="Handpicked" items={handpicked.slice(0, 6)} />
        {newest.isPending ? (
          <ResourceGridSkeleton count={3} />
        ) : newest.isError ? (
          <StateMessage
            isError
            title="New additions did not load"
            action={<Button onClick={() => void newest.refetch()}>Load them again</Button>}
          />
        ) : newest.data.items.length === 0 ? (
          <StateMessage
            title="The first resources are on their way"
            description="People are choosing and checking them now. Come back soon."
          />
        ) : (
          <Row
            title="New additions"
            items={newest.data.items.slice(0, 6)}
            more={link("/explore", "See everything")}
          />
        )}
        {categories.length > 0 && (
          <section aria-labelledby="subjects-home">
            <h2 id="subjects-home" className="mb-5 text-3xl sm:text-4xl">
              Browse by subject
            </h2>
            <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map(({ id, slug, name, isLive }) => (
                <li key={id} className="border-b">
                  <Link
                    href={explorePath({ category: slug })}
                    className="block py-4 text-lg font-semibold transition-[padding,color] duration-200 hover:pl-2 hover:text-primary"
                  >
                    {name}
                    {!isLive && (
                      <span className="font-normal text-muted-foreground"> (coming soon)</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
