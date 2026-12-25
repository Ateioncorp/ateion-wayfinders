"use client";

import Link from "next/link";
import { PageHeader, pageWidth } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { ResourceGrid, ResourceGridSkeleton } from "@/features/resources/components/ResourceGrid";
import { ApiRequestError } from "@/lib/apiClient";
import { useCuratedCollection } from "../hooks";

export function CuratedCollectionView({ slug }: { slug: string }) {
  const { data: collection, isPending, error, refetch } = useCuratedCollection(slug);

  if (isPending) {
    return (
      <div className={pageWidth}>
        <ResourceGridSkeleton count={6} />
      </div>
    );
  }
  if (error) {
    const isMissing = error instanceof ApiRequestError && error.status === 404;
    return (
      <div className={pageWidth}>
        <StateMessage
          isError
          title={isMissing ? "We could not find that collection" : "This collection did not load"}
          action={
            isMissing ? (
              <Link href="/collections" className={buttonVariants()}>
                All collections
              </Link>
            ) : (
              <Button onClick={() => void refetch()}>Load it again</Button>
            )
          }
        />
      </div>
    );
  }
  return (
    <div className={pageWidth}>
      <Link
        href="/collections"
        className="mb-6 inline-block py-1 font-semibold underline underline-offset-4"
      >
        All collections
      </Link>
      <PageHeader title={collection.title} intro={collection.description ?? undefined} />
      {collection.items.length === 0 ? (
        <StateMessage
          title="This collection has no live resources yet"
          action={
            <Link href="/explore" className={buttonVariants()}>
              Explore the library
            </Link>
          }
        />
      ) : (
        <ResourceGrid items={collection.items} className="mt-10" />
      )}
    </div>
  );
}
