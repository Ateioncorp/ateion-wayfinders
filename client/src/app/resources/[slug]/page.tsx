import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ResourcePage } from "@/features/resources/components/ResourcePage";
import { fetchResource } from "@/features/resources/api";
import { resourceQuery } from "@/features/resources/queries";
import { ApiRequestError } from "@/lib/apiClient";
import { getQueryClient } from "@/lib/queryClient";

/** One request for both the metadata and the page. null: the API is down, the browser asks again. */
const load = cache(async (slug: string) => {
  try {
    return await fetchResource(slug);
  } catch (error) {
    const isMissing =
      error instanceof ApiRequestError && (error.status === 404 || error.status === 400);
    if (isMissing) notFound();
    return null;
  }
});

export async function generateMetadata({
  params,
}: PageProps<"/resources/[slug]">): Promise<Metadata> {
  const resource = await load((await params).slug);
  return {
    title: resource?.title ?? "Resource",
    description: resource?.summary?.slice(0, 160),
  };
}

export default async function Page({ params }: PageProps<"/resources/[slug]">) {
  const { slug } = await params;
  const resource = await load(slug);
  const queryClient = getQueryClient();
  if (resource) queryClient.setQueryData(resourceQuery(slug).queryKey, resource);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ResourcePage slug={slug} />
    </HydrationBoundary>
  );
}
