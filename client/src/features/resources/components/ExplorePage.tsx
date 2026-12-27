"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Pager } from "@/components/shared/Pager";
import { pageWidth } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { SelectField } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { countNarrowing, explorePath, readFilters, type ExploreFilters } from "../filters";
import { useResources } from "../hooks/useResources";
import type { CategoryOption } from "../types";
import { ExploreFilters as Filters } from "./ExploreFilters";
import { ResourceGrid, ResourceGridSkeleton } from "./ResourceGrid";
import { RandomButton } from "./RandomButton";
import { SearchBox } from "./SearchBox";
import { TopicRequest } from "./TopicRequest";

const findCategory = (categories: CategoryOption[], slug?: string) =>
  categories.flatMap((one) => [one, ...(one.children ?? [])]).find((one) => one.slug === slug);

export function ExplorePage({ categories }: { categories: CategoryOption[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const filters = readFilters((name) => params.get(name));
  const { data, isPending, isError, isPlaceholderData, refetch } = useResources(filters);
  const narrowing = countNarrowing(filters);
  const category = findCategory(categories, filters.category);
  const isPlain = narrowing === 0 && !filters.q;

  const go = (change: Partial<ExploreFilters>) =>
    router.push(explorePath({ ...filters, page: 1, ...change }), { scroll: "page" in change });

  return (
    <>
      <div className="starry bg-night text-night-foreground">
        <div className={cn(pageWidth, "sm:py-16")}>
          <h1 className="max-w-4xl text-4xl leading-tight break-words sm:text-6xl">
            {filters.q ? `Results for “${filters.q}”` : (category?.name ?? "Explore the library")}
          </h1>
          <div className="mt-7">
            <SearchBox filters={filters} />
          </div>
          <RandomButton className="mt-4" />
          {isPlain && categories.length > 0 && (
            <nav aria-label="Subjects" className="mt-8">
              <ul className="flex flex-wrap gap-x-5 gap-y-2">
                {categories.map(({ id, slug, name, isLive }) => (
                  <li key={id}>
                    <Link
                      href={explorePath({ category: slug })}
                      className="inline-block py-1 text-night-muted underline decoration-night-muted/40 underline-offset-4 hover:text-night-foreground hover:decoration-premium focus-visible:outline-premium"
                    >
                      {name}
                      {!isLive && " (coming soon)"}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </div>

      <div className={cn(pageWidth, "grid gap-10 lg:grid-cols-[16rem_1fr] lg:gap-14")}>
        <section aria-label="Filters">
          {/* Open on large screens through CSS, so it needs no script to be right. */}
          <details className="group lg:hidden">
            <summary className="flex h-12 cursor-pointer items-center justify-between rounded-md border border-input px-4 font-semibold">
              Filters{narrowing > 0 && ` (${narrowing})`}
              <span aria-hidden className="transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <div className="pt-5">
              <Filters
                filters={filters}
                categories={categories}
                onChange={(name, value) => go({ [name]: value })}
              />
            </div>
          </details>
          <div className="hidden lg:block">
            <Filters
              filters={filters}
              categories={categories}
              onChange={(name, value) => go({ [name]: value })}
            />
          </div>
          {narrowing > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="mt-5"
              onClick={() => router.push(explorePath({ q: filters.q }), { scroll: false })}
            >
              Clear filters
            </Button>
          )}
        </section>

        <section aria-label="Results" aria-busy={isPlaceholderData}>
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
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <p role="status" className="text-lg">
                  {data.totalRecords === 1 ? "1 resource" : `${data.totalRecords} resources`}
                </p>
                <div className="w-44">
                  <SelectField
                    label="Order"
                    value={filters.sort ?? (filters.q ? "relevance" : "newest")}
                    onChange={(event) => go({ sort: event.target.value })}
                  >
                    {filters.q && <option value="relevance">Best match</option>}
                    <option value="newest">Newest</option>
                    <option value="title">A to Z</option>
                  </SelectField>
                </div>
              </div>
              {data.items.length > 0 ? (
                <ResourceGrid items={data.items} />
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
