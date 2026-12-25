import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { fetchPathways } from "@/features/pathways/api";
import { PathwaysPage } from "@/features/pathways/components/PathwaysPage";
import { pathwayKeys } from "@/features/pathways/keys";
import { getQueryClient } from "@/lib/queryClient";

export const metadata: Metadata = {
  title: "Learning pathways",
  description: "Step-by-step routes through the library, built by people.",
};
export const dynamic = "force-dynamic";

export default async function Page() {
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery({
    queryKey: pathwayKeys.list(),
    queryFn: fetchPathways,
    retry: false,
  });
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <PathwaysPage />
    </HydrationBoundary>
  );
}
