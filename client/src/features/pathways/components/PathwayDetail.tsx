"use client";

import Link from "next/link";
import { PageHeader, pageWidth } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { ResourceCard } from "@/features/resources/components/ResourceCard";
import { LEVELS } from "@/features/resources/labels";
import { ApiRequestError } from "@/lib/apiClient";
import { useCurrentUser } from "@/lib/session";
import { usePathwayProgress, usePublicPathway, useStartPathway } from "../hooks";

const STATUS_LABEL: Record<string, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
};

export function PathwayDetail({ slug }: { slug: string }) {
  const { user } = useCurrentUser();
  const publicQuery = usePublicPathway(slug);
  const progressQuery = usePathwayProgress(slug);
  const start = useStartPathway(slug);

  const data = progressQuery.data ?? publicQuery.data;
  const isPending = !data && (publicQuery.isPending || (!!user && progressQuery.isPending));
  const error = data ? null : (progressQuery.error ?? publicQuery.error);

  if (isPending) return <p role="status" className={pageWidth}>Loading the pathway</p>;
  if (error || !data) {
    const isMissing = error instanceof ApiRequestError && error.status === 404;
    return (
      <div className={pageWidth}>
        <StateMessage
          isError
          title={isMissing ? "We could not find that pathway" : "This pathway did not load"}
          action={
            isMissing ? (
              <Link href="/pathways" className={buttonVariants()}>
                All pathways
              </Link>
            ) : (
              <Button onClick={() => void publicQuery.refetch()}>Load it again</Button>
            )
          }
        />
      </div>
    );
  }

  const { pathway, progress, stages, enrolledAt, completedAt } = data;
  const isEnrolled = enrolledAt !== null;

  return (
    <div className={pageWidth}>
      <Link
        href="/pathways"
        className="mb-6 inline-block py-1 font-semibold underline underline-offset-4"
      >
        All pathways
      </Link>
      <PageHeader
        title={pathway.title}
        intro={pathway.description ?? undefined}
      >
        {!user ? (
          <Link href={`/login?next=/pathways/${pathway.slug}`} className={buttonVariants()}>
            Log in to start
          </Link>
        ) : (
          !isEnrolled && (
            <Button disabled={start.isPending} onClick={() => start.mutate()}>
              {start.isPending ? "Starting…" : "Start this pathway"}
            </Button>
          )
        )}
      </PageHeader>

      <p className="mt-4 text-lg">
        {pathway.category?.name ?? "All subjects"} ·{" "}
        {LEVELS[pathway.difficulty as keyof typeof LEVELS] ?? pathway.difficulty}
      </p>

      {start.error && (
        <p role="alert" className="mt-3 text-destructive">
          {start.error.message}
        </p>
      )}

      {user && isEnrolled && (
        <section aria-label="Your progress" className="mt-8 rounded-lg border bg-card p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p className="font-semibold">
              {progress.complete
                ? "You have completed this pathway."
                : `${progress.completedRequired} of ${progress.requiredItems} required resources completed`}
            </p>
            <p className="text-sm text-muted-foreground">
              {completedAt
                ? `Completed ${new Date(completedAt).toLocaleDateString("en-IN")}`
                : `${progress.percent}%`}
            </p>
          </div>
          <div
            role="progressbar"
            aria-label="Pathway progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.percent}
            className="mt-4 h-2.5 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full bg-art-clay" style={{ width: `${progress.percent}%` }} />
          </div>
          {!progress.complete && (
            <p className="mt-3 text-sm text-muted-foreground">
              Open a resource below and mark it completed in your library.
            </p>
          )}
        </section>
      )}

      <ol className="mt-12 space-y-12">
        {stages.map((stage) => (
          <li key={stage.id}>
            <h2 className="text-3xl">
              {stage.position + 1}. {stage.title}
            </h2>
            {stage.description && (
              <p className="mt-2 max-w-2xl text-muted-foreground">{stage.description}</p>
            )}
            {stage.items.length === 0 ? (
              <p className="mt-4 text-muted-foreground">No resources in this stage yet.</p>
            ) : (
              <ul className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
                {stage.items.map(({ resource, isOptional, status }) => (
                  <li key={resource.id}>
                    <ResourceCard resource={resource} />
                    <p className="mt-2 text-sm font-semibold">
                      {user ? STATUS_LABEL[status] ?? status : "Open resource"}
                      {isOptional && " · Optional"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
