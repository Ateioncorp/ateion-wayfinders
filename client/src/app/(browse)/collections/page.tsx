import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { CollectionsPage } from "@/features/collections/components/CollectionsPage";
import { fetchCuratedCollections } from "@/features/collections/api";
import { curatedCollectionKeys } from "@/features/collections/keys";
import { getQueryClient } from "@/lib/queryClient";

export const metadata: Metadata = {
  title: "Curated collections",
  description: "Hand-picked sets of learning resources put together by the Wayfinders team.",
};
export const dynamic = "force-dynamic";

export default async function Page() {
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery({
    queryKey: curatedCollectionKeys.list(),
    queryFn: fetchCuratedCollections,
    retry: false,
  });
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CollectionsPage />
    </HydrationBoundary>
  );
}
