"use client";

import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Comments } from "@/features/comments/components/Comments";
import { ResourceProgress } from "@/features/learning/components/ResourceProgress";
import { CollectionMenu } from "@/features/resources/components/CollectionMenu";
import { ResourceCard } from "@/features/resources/components/ResourceCard";
import { ResourceFacts } from "@/features/resources/components/ResourceFacts";
import { SaveButton } from "@/features/resources/components/SaveButton";
import { explorePath } from "@/features/resources/filters";
import { useSetProgress } from "@/features/resources/hooks/useLibrary";
import { useResources } from "@/features/resources/hooks/useResources";
import { LEVELS } from "@/features/resources/labels";
import type { ResourceCard as Card, ResourceDetail } from "@/features/resources/types";
import { useCurrentUser } from "@/lib/session";
import { upNext } from "../upNext";
import { UpNext } from "./UpNext";
import { WatchPlayer } from "./WatchPlayer";

const topicLink = "font-semibold text-primary underline-offset-4 hover:underline";

/** After the video: offers to remember it, and says where to go next. Never marks anything itself. */
function FinishedNote({ resource, next }: { resource: ResourceDetail; next?: Card }) {
  const { user } = useCurrentUser();
  const save = useSetProgress(resource.id);
  return (
    <div
      role="status"
      className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg bg-secondary px-4 py-3"
    >
      <p className="font-semibold">You made it to the end.</p>
      {user ? (
        save.isSuccess ? (
          <p className="font-semibold">Marked as watched.</p>
        ) : (
          <Button
            size="sm"
            disabled={save.isPending}
            onClick={() => save.mutate({ status: "completed" })}
          >
            Mark as watched
          </Button>
        )
      ) : (
        <p>
          <Link href="/login" className="font-semibold underline underline-offset-4">
            Log in
          </Link>{" "}
          to keep track of what you have watched.
        </p>
      )}
      {next && (
        <Link
          href={`/resources/${next.slug}`}
          className="font-semibold underline underline-offset-4"
        >
          Next: {next.title}
        </Link>
      )}
      {save.error && (
        <p role="alert" className="text-sm text-destructive">
          {save.error.message}
        </p>
      )}
    </div>
  );
}

/** Player, title and description on one side; other videos on the other. */
export function WatchPage({ resource, videoId }: { resource: ResourceDetail; videoId: string }) {
  const { user } = useCurrentUser();
  const [milestone, setMilestone] = useState<"nearEnd" | "ended" | null>(null);
  const { data: videos } = useResources({ page: 1, format: "video", sort: "newest" });
  const others = upNext(resource, videos?.items ?? []);
  const source = resource.sourceName ?? "the original site";
  const link = resource.externalUrl ?? `https://www.youtube.com/watch?v=${videoId}`;
  const by = [resource.creators.join(", "), resource.sourceName, LEVELS[resource.difficulty]];
  const cross = resource.interdisciplinaryLinks ?? [];

  return (
    <div className="mx-auto grid w-full max-w-[100rem] gap-6 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="min-w-0">
        <WatchPlayer
          videoId={videoId}
          title={resource.title}
          onMilestone={(reached) =>
            setMilestone((current) => (current === "ended" ? current : reached))
          }
        />
        {milestone && <FinishedNote resource={resource} next={others[0]} />}

        <h1 className="mt-4 text-2xl leading-tight break-words sm:text-3xl">{resource.title}</h1>
        <p className="mt-1 text-muted-foreground">{by.filter(Boolean).join(", ")}</p>
        <div className="mt-3 flex flex-wrap items-start gap-2">
          <SaveButton id={resource.id} title={resource.title} look="full" />
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            Open at {source}
            <ExternalLink aria-hidden className="size-4" />
          </a>
          {user && <CollectionMenu resourceId={resource.id} />}
        </div>

        <section aria-label="Description" className="mt-4 rounded-xl bg-muted p-4">
          {resource.summary && (
            <p className="max-w-3xl leading-relaxed whitespace-pre-line">{resource.summary}</p>
          )}
          {resource.prerequisites.length > 0 && (
            <p className="mt-3">
              <strong>Before you start:</strong> {resource.prerequisites.join("; ")}
            </p>
          )}
          {resource.qualityLabels && resource.qualityLabels.length > 0 && (
            <p className="mt-3">
              <strong>Quality:</strong> {resource.qualityLabels.join(", ")}
            </p>
          )}
          <ul aria-label="Topics" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 empty:hidden">
            {resource.categories.map(({ id, slug, name }) => (
              <li key={id}>
                <Link href={explorePath({ category: slug })} className={topicLink}>
                  {name}
                </Link>
              </li>
            ))}
            {resource.tags.map((tag) => (
              <li key={tag}>
                <Link href={explorePath({ q: tag })} className={topicLink}>
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
          <details className="mt-3">
            <summary className="cursor-pointer font-semibold">Details and licence</summary>
            <div className="mt-2 max-w-xl">
              <ResourceFacts resource={resource} />
            </div>
          </details>
        </section>

        <details className="mt-3 rounded-xl border p-4 [&_section]:mt-3 [&_section]:border-0 [&_section]:pt-0">
          <summary className="cursor-pointer font-semibold">My progress and notes</summary>
          <div className="mt-3">
            <ResourceProgress resourceId={resource.id} />
          </div>
        </details>

        <Comments slug={resource.slug} />

        {cross.length > 0 && (
          <section aria-labelledby="cross-subject" className="mt-6">
            <h2 id="cross-subject" className="mb-3 text-xl">
              Across subjects
            </h2>
            <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {cross.map(({ why, resource: linked }) => (
                <li key={linked.id}>
                  <ResourceCard resource={linked} />
                  {why && <p className="mt-2 text-sm">{why}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <aside aria-label="Other videos" className="min-w-0">
        <UpNext items={others} />
      </aside>
    </div>
  );
}
