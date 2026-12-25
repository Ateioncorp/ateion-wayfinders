"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";
import { pageWidth } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { reportBrokenLink } from "../api";
import { explorePath } from "../filters";
import { useRecordView } from "../hooks/useLibrary";
import { useResource } from "../hooks/useResources";
import { LEVELS, durationText, formatName, languageName } from "../labels";
import { ResourceProgress } from "@/features/learning/components/ResourceProgress";
import { AccessButton } from "./AccessButton";
import { CollectionMenu } from "./CollectionMenu";
import { CoverArt } from "./CoverArt";
import { ResourceCard } from "./ResourceCard";
import { ResourceGrid, ResourceGridSkeleton } from "./ResourceGrid";
import { SaveButton } from "./SaveButton";

const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-6 border-b py-3 last:border-0">
      <dt className="text-muted-foreground">{name}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  );
}

export function ResourcePage({ slug }: { slug: string }) {
  const { data: resource, isPending, isError, refetch } = useResource(slug);
  const { user } = useCurrentUser();
  const report = useMutation({ mutationFn: reportBrokenLink });
  useRecordView(resource?.id);

  if (isPending) {
    return (
      <div className={pageWidth}>
        <ResourceGridSkeleton count={3} />
      </div>
    );
  }
  if (isError) {
    return (
      <StateMessage
        isError
        title="This resource did not load"
        action={<Button onClick={() => void refetch()}>Load it again</Button>}
      />
    );
  }
  const { creators, prerequisites, licence, lastVerifiedAt, durationMinutes, related } = resource;

  return (
    <div className={pageWidth}>
      <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
        <article>
          <nav aria-label="Subjects">
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {resource.categories.map((category) => (
                <li key={category.id}>
                  <Link
                    href={explorePath({ category: category.slug })}
                    className="inline-block py-1 font-semibold text-primary underline decoration-art-clay/50 decoration-2 underline-offset-4 hover:decoration-art-clay"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <h1 className="mt-3 text-4xl leading-[1.08] break-words sm:text-6xl">{resource.title}</h1>
          {creators.length > 0 && <p className="mt-4 text-xl">By {creators.join(", ")}</p>}
          {resource.summary && (
            <p className="mt-6 max-w-2xl text-lg leading-relaxed whitespace-pre-line sm:text-xl">
              {resource.summary}
            </p>
          )}

          {resource.qualityLabels && resource.qualityLabels.length > 0 && (
            <ul aria-label="Quality labels" className="mt-4 flex flex-wrap gap-2">
              {resource.qualityLabels.map((label) => (
                <li
                  key={label}
                  className="rounded-full border border-art-sage bg-card px-3 py-1 text-sm font-semibold"
                >
                  {label}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-8">
            <AccessButton resource={resource} />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <SaveButton id={resource.id} title={resource.title} look="full" />
            {user && <CollectionMenu resourceId={resource.id} />}
          </div>

          {prerequisites.length > 0 && (
            <section aria-labelledby="before" className="mt-12">
              <h2 id="before" className="text-3xl">
                Before you start
              </h2>
              <ul className="mt-4 space-y-2 text-lg">
                {prerequisites.map((item) => (
                  <li key={item} className="border-l-4 border-art-sage pl-4">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {resource.tags.length > 0 && (
            <section aria-labelledby="topics" className="mt-12">
              <h2 id="topics" className="text-3xl">
                Topics
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {resource.tags.map((tag) => (
                  <li key={tag}>
                    <Link
                      href={explorePath({ q: tag })}
                      className="inline-block rounded-full border px-3 py-1 font-medium underline-offset-4 hover:underline"
                    >
                      {tag}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <ResourceProgress resourceId={resource.id} />
        </article>

        <aside aria-label="Details">
          <div className="group overflow-hidden rounded-xl">
            <CoverArt slug={resource.slug} format={resource.format} />
          </div>
          <dl className="mt-6">
            <Fact name="Format">{formatName(resource.format)}</Fact>
            <Fact name="Level">{LEVELS[resource.difficulty]}</Fact>
            {durationMinutes && <Fact name="Time">{durationText(durationMinutes)}</Fact>}
            <Fact name="Language">{languageName(resource.language)}</Fact>
            {resource.sourceName && <Fact name="Source">{resource.sourceName}</Fact>}
            {licence && (
              <Fact name="Licence">
                {licence.url ? (
                  <a
                    href={licence.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4"
                  >
                    {licence.name}
                  </a>
                ) : (
                  licence.name
                )}
              </Fact>
            )}
            {lastVerifiedAt && (
              <Fact name="Link last checked">{day.format(new Date(lastVerifiedAt))}</Fact>
            )}
          </dl>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            {report.isSuccess ? (
              <p role="status">Thank you. We will check the link.</p>
            ) : (
              <button
                type="button"
                disabled={report.isPending}
                onClick={() => report.mutate(slug)}
                className="cursor-pointer py-1 underline underline-offset-4"
              >
                The link does not work
              </button>
            )}
            <Link href={`/takedown?page=${slug}`} className="py-1 underline underline-offset-4">
              Report a rights problem
            </Link>
          </div>
          {report.isError && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {report.error.message}
            </p>
          )}
        </aside>
      </div>

      {resource.interdisciplinaryLinks && resource.interdisciplinaryLinks.length > 0 && (
        <section aria-labelledby="cross-subject" className="mt-20">
          <h2 id="cross-subject" className="mb-3 text-3xl sm:text-4xl">
            Across subjects
          </h2>
          <p className="mb-8 max-w-2xl text-lg text-muted-foreground">
            People who teach this subject also connect it to these.
          </p>
          <ul className="grid gap-6 md:grid-cols-2">
            {resource.interdisciplinaryLinks.map(({ why, resource: linked }) => (
              <li key={linked.id} className="rounded-lg border bg-card p-5">
                <ResourceCard resource={linked} />
                {why && <p className="mt-4 border-l-4 border-art-clay pl-3">{why}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="related" className={cn("mt-20")}>
          <h2 id="related" className="mb-8 text-3xl sm:text-4xl">
            Where this can lead
          </h2>
          <ResourceGrid items={related.slice(0, 3)} />
        </section>
      )}
    </div>
  );
}
