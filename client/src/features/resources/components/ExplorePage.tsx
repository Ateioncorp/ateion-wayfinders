"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Pager } from "@/components/shared/Pager";
import { pageWidth } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { countNarrowing, explorePath, readFilters, type ExploreFilters } from "../filters";
import { useResources } from "../hooks/useResources";
import type { CategoryOption } from "../types";
import { FilterMenu } from "./FilterMenu";
import { ResourceGrid, ResourceGridSkeleton } from "./ResourceGrid";
import { RandomButton } from "./RandomButton";
import { Shelf } from "./Shelf";
import { SearchBox } from "./SearchBox";
import { TopicRequest } from "./TopicRequest";

const findCategory = (categories: CategoryOption[], slug?: string) =>
  categories.flatMap((one) => [one, ...(one.children ?? [])]).find((one) => one.slug === slug);

/** Below this, shelves would only repeat the grid under them. */
const SHELVES_FROM = 13;

export function ExplorePage({ categories }: { categories: CategoryOption[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const filters = readFilters((name) => params.get(name));
  const { data, isPending, isError, isPlaceholderData, refetch } = useResources(filters);
  const narrowing = countNarrowing(filters);
  const category = findCategory(categories, filters.category);
  const isPlain = narrowing === 0 && !filters.q;
  const showShelves =
    isPlain && filters.page === 1 && !filters.sort && (data?.totalRecords ?? 0) >= SHELVES_FROM;
  const quick = useResources({ page: 1, duration: "short" });
  const beginner = useResources({ page: 1, difficulty: "beginner" });

  const go = (change: Partial<ExploreFilters>) =>
    router.push(explorePath({ ...filters, page: 1, ...change }), { scroll: "page" in change });

  return (
    <>
      <div className={cn(pageWidth, "space-y-8 py-6 sm:py-8")}>
        <header>
          <h1 className="text-3xl break-words sm:text-4xl">
            {filters.q ? `Results for “${filters.q}”` : (category?.name ?? "Explore the library")}
          </h1>
          <div className="mt-4 flex flex-wrap items-start gap-3">
            <div className="w-full max-w-2xl lg:w-[36rem]">
              <SearchBox filters={filters} />
            </div>
            <FilterMenu
              filters={filters}
              categories={categories}
              onChange={(name, value) => go({ [name]: value })}
              onClear={() => router.push(explorePath({ q: filters.q }), { scroll: false })}
            />
            <RandomButton />
          </div>
        </header>

        {showShelves && (
          <>
            <Shelf
              title="Quick watches"
              note="Under half an hour."
              seeAll={explorePath({ duration: "short" })}
              items={quick.data?.items}
            />
            <Shelf
              title="Starting from zero"
              note="No background needed."
              seeAll={explorePath({ difficulty: "beginner" })}
              items={beginner.data?.items}
            />
          </>
        )}

        <section aria-label="Results" aria-busy={isPlaceholderData}>
          {showShelves && <h2 className="mb-2 text-2xl sm:text-3xl">Everything in the library</h2>}
          {isPending ? (
            <ResourceGridSkeleton />
          ) : isError ? (
            <StateMessage
              isError
              title="The library did not load"
              action={<Button onClick={() => void refetch()}>Load it again</Button>}
            />
          ) : data.totalRecords === 0 ? (
            isPlain ? (
              <StateMessage
                title="The first resources are on their way"
                description="People are choosing and checking them now. Come back soon."
              />
            ) : (
              <div className="space-y-8">
                <div>
                  <h2 className="text-3xl">Nothing here yet</h2>
                  <p className="mt-2 max-w-lg text-lg text-muted-foreground">
                    {narrowing > 0
                      ? "Try fewer filters, or ask us to add it."
                      : "Try another word, or ask us to add it."}
                  </p>
                </div>
                <TopicRequest key={filters.q} topic={filters.q} />
              </div>
            )
          ) : (
            <div className={cn("transition-opacity", isPlaceholderData && "opacity-60")}>
              <p role="status" className="mb-4 text-sm text-muted-foreground">
                {data.totalRecords === 1 ? "1 resource" : `${data.totalRecords} resources`}
              </p>
              {data.items.length > 0 ? (
                <ResourceGrid items={data.items} className="xl:grid-cols-4" />
              ) : (
                <StateMessage
                  title="There is no such page"
                  action={
                    <Link href={explorePath({ ...filters, page: 1 })} className={buttonVariants()}>
                      Go to page 1
                    </Link>
                  }
                />
              )}
              <Pager
                page={data.page}
                totalPages={data.totalPages}
                onPage={(page) => go({ page })}
              />
            </div>
          )}
        </section>
      </div>
    </>
  );
}
