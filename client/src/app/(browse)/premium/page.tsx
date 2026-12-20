import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { PremiumPage } from "@/features/waitlist/components/PremiumPage";
import { plansQuery } from "@/features/waitlist/queries";
import { getQueryClient } from "@/lib/queryClient";

export const metadata: Metadata = {
  title: "Premium",
  description: "What Premium will add, the planned prices and the free waitlist.",
};
export const dynamic = "force-dynamic";

export default async function Page() {
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery({ ...plansQuery, retry: false });
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <PremiumPage />
    </HydrationBoundary>
  );
}
