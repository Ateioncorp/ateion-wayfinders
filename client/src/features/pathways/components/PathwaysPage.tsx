"use client";

import Link from "next/link";
import { PageHeader, pageWidth } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LEVELS } from "@/features/resources/labels";
import { useMyPathways, usePathways } from "../hooks";

const progressLine = (startedAt: string, completedAt: string | null) =>
  completedAt
    ? `Completed ${new Date(completedAt).toLocaleDateString("en-IN")}`
    : `Started ${new Date(startedAt).toLocaleDateString("en-IN")}`;

export function PathwaysPage() {
  const { data: pathways = [], isPending, isError, refetch } = usePathways();
  const mine = useMyPathways();

  return (
    <div className={pageWidth}>
      <PageHeader
        title="Learning pathways"
        intro="Step-by-step routes through the library, built by people. Mark resources in your library as you go."
      />
      {mine.data && mine.data.length > 0 && (
        <section aria-labelledby="my-pathways" className="mt-10">
          <h2 id="my-pathways" className="text-2xl sm:text-3xl">
            Your pathways
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mine.data.map((pathway) => (
              <li key={pathway.slug} className="rounded-lg border bg-card p-5">
                <Link
                  href={`/pathways/${pathway.slug}`}
                  className="font-display text-2xl underline-offset-4 hover:underline"
                >
                  {pathway.title}
                </Link>
                <p className="mt-2 text-sm text-muted-foreground">
                  {progressLine(pathway.startedAt, pathway.completedAt)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isPending ? (
        <div role="status" className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <span className="sr-only">Loading pathways</span>
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-44 w-full rounded-lg" />
          ))}
        </div>
      ) : isError ? (
        <StateMessage
          isError
          title="The pathways did not load"
          action={<Button onClick={() => void refetch()}>Load them again</Button>}
        />
      ) : pathways.length === 0 ? (
        <StateMessage
          title="No pathways published yet"
          description="Meanwhile, explore the rest of the library."
          action={
            <Link href="/explore" className={buttonVariants()}>
              Explore the library
            </Link>
          }
        />
      ) : (
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pathways.map((pathway) => (
            <li key={pathway.id} className="bookplate flex h-full flex-col bg-card p-6">
              <p className="text-sm font-semibold text-muted-foreground">
                {pathway.category?.name ?? "All subjects"} · {LEVELS[pathway.difficulty as keyof typeof LEVELS] ?? pathway.difficulty}
              </p>
              <h2 className="mt-2 text-2xl leading-snug">
                <Link
                  href={`/pathways/${pathway.slug}`}
                  className="underline-offset-4 hover:underline"
                >
                  {pathway.title}
                </Link>
              </h2>
              {pathway.description && (
                <p className="mt-3 line-clamp-4 text-muted-foreground">{pathway.description}</p>
              )}
              <p className="mt-auto pt-5 text-sm font-semibold">
                {pathway.stageCount === 1 ? "1 stage" : `${pathway.stageCount} stages`} ·{" "}
                {pathway.resourceCount === 1 ? "1 resource" : `${pathway.resourceCount} resources`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
