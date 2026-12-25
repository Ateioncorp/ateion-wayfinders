import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { fetchCuratedCollection } from "@/features/collections/api";
import { CuratedCollectionView } from "@/features/collections/components/CuratedCollectionView";
import { curatedCollectionKeys } from "@/features/collections/keys";
import { getQueryClient } from "@/lib/queryClient";

async function load(slug: string) {
  try {
    return await fetchCuratedCollection(slug);
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const collection = await load((await params).slug);
  return {
    title: collection?.title ?? "Collection",
    description: collection?.description?.slice(0, 160),
  };
}

export default async function Page({ params }: PageProps<"/collections/[slug]">) {
  const { slug } = await params;
  const collection = await load(slug);
  const queryClient = getQueryClient();
  if (collection) {
    queryClient.setQueryData(curatedCollectionKeys.detail(slug), collection);
  }
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CuratedCollectionView slug={slug} />
    </HydrationBoundary>
  );
}
