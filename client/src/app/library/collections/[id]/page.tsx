import type { Metadata } from "next";
import { CollectionPage } from "@/features/resources/components/CollectionPage";

export const metadata: Metadata = { title: "Collection", robots: { index: false } };

export default async function Page({ params }: PageProps<"/library/collections/[id]">) {
  return <CollectionPage id={(await params).id} />;
}
