import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { fetchCategories } from "@/features/categories/api";
import { ExplorePage } from "@/features/resources/components/ExplorePage";
import { readFilters } from "@/features/resources/filters";
import { filterOptionsQuery, resourceListQuery } from "@/features/resources/queries";
import { getQueryClient } from "@/lib/queryClient";

export const metadata: Metadata = {
  title: "Explore",
  description: "Search courses, lectures, articles and more, each one picked by people.",
};

export default async function Page({ searchParams }: PageProps<"/explore">) {
  const params = await searchParams;
  const filters = readFilters((name) => [params[name]].flat()[0]);
  const queryClient = getQueryClient();
  const [categories] = await Promise.all([
    fetchCategories().catch(() => []),
    queryClient.prefetchQuery({ ...resourceListQuery(filters), retry: false }),
    queryClient.prefetchQuery({ ...filterOptionsQuery, retry: false }),
  ]);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ExplorePage categories={categories} />
    </HydrationBoundary>
  );
}
