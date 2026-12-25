"use client";

import Link from "next/link";
import { PageHeader, pageWidth } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCuratedCollections } from "../hooks";

export function CollectionsPage() {
  const { data: collections = [], isPending, isError, refetch } = useCuratedCollections();

  return (
    <div className={pageWidth}>
      <PageHeader
        title="Curated collections"
        intro="Hand-picked sets of resources put together by the Wayfinders team, around one question or subject."
      />
      {isPending ? (
        <div role="status" className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <span className="sr-only">Loading collections</span>
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-44 w-full rounded-lg" />
          ))}
        </div>
      ) : isError ? (
        <StateMessage
          isError
          title="The collections did not load"
          action={<Button onClick={() => void refetch()}>Load them again</Button>}
        />
      ) : collections.length === 0 ? (
        <StateMessage
          title="No public collections yet"
          description="Meanwhile, explore the rest of the library."
          action={
            <Link href="/explore" className={buttonVariants()}>
              Explore the library
            </Link>
          }
        />
      ) : (
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => (
            <li key={collection.id} className="bookplate flex h-full flex-col bg-card p-6">
              <h2 className="text-2xl leading-snug">
                <Link
                  href={`/collections/${collection.slug}`}
                  className="underline-offset-4 hover:underline"
                >
                  {collection.title}
                </Link>
              </h2>
              {collection.description && (
                <p className="mt-3 line-clamp-4 text-muted-foreground">{collection.description}</p>
              )}
              <p className="mt-auto pt-5 text-sm font-semibold">
                {collection.resourceCount === 1
                  ? "1 resource"
                  : `${collection.resourceCount} resources`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
