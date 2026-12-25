import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { fetchPathway } from "@/features/pathways/api";
import { PathwayDetail } from "@/features/pathways/components/PathwayDetail";
import { pathwayKeys } from "@/features/pathways/keys";
import { getQueryClient } from "@/lib/queryClient";

async function load(slug: string) {
  try {
    return await fetchPathway(slug);
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: PageProps<"/pathways/[slug]">): Promise<Metadata> {
  const data = await load((await params).slug);
  return {
    title: data?.pathway.title ?? "Pathway",
    description: data?.pathway.description?.slice(0, 160),
  };
}

export default async function Page({ params }: PageProps<"/pathways/[slug]">) {
  const { slug } = await params;
  const data = await load(slug);
  const queryClient = getQueryClient();
  if (data) queryClient.setQueryData(pathwayKeys.detail(slug), data);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <PathwayDetail slug={slug} />
    </HydrationBoundary>
  );
}
