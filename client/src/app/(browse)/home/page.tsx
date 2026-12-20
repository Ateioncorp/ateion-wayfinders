import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { fetchCategories } from "@/features/categories/api";
import { HomePage } from "@/features/resources/components/HomePage";
import { NEWEST, handpickedQuery, resourceListQuery } from "@/features/resources/queries";
import { getQueryClient } from "@/lib/queryClient";

export const metadata: Metadata = { title: "Home" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const queryClient = getQueryClient();
  const [categories] = await Promise.all([
    fetchCategories().catch(() => []),
    queryClient.prefetchQuery({ ...resourceListQuery(NEWEST), retry: false }),
    queryClient.prefetchQuery({ ...handpickedQuery, retry: false }),
  ]);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <HomePage categories={categories} />
    </HydrationBoundary>
  );
}
