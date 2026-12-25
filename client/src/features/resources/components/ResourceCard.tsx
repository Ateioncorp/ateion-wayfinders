import { Lock } from "lucide-react";
import Link from "next/link";
import { LEVELS, durationText, formatName } from "../labels";
import type { ResourceCard as Card } from "../types";
import { CoverArt } from "./CoverArt";
import { SaveButton } from "./SaveButton";

export function ResourceCard({ resource }: { resource: Card }) {
  const { slug, title, summary, format, difficulty, durationMinutes, sourceName, tier } = resource;
  const by = sourceName ?? resource.creators[0];
  return (
    <article className="group relative flex h-full flex-col">
      <div className="overflow-hidden rounded-xl">
        <CoverArt slug={slug} format={format} />
      </div>
      <h3 className="mt-4 text-xl leading-snug sm:text-2xl">
        {/* The link covers the whole card; the save button sits above it. */}
        <Link
          href={`/resources/${slug}`}
          className="decoration-art-clay decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0 after:rounded-xl"
        >
          {title}
        </Link>
      </h3>
      {by && <p className="mt-1 font-semibold text-primary">{by}</p>}
      {summary && <p className="mt-2 line-clamp-2 text-muted-foreground">{summary}</p>}
      <p className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3 text-sm">
        {tier === "premium" && (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-premium px-2 py-0.5 font-semibold text-premium-foreground">
            <Lock aria-hidden className="size-3.5" />
            Premium
          </span>
        )}
        {resource.qualityLabels?.map((label) => (
          <span key={label} className="rounded-sm bg-secondary px-2 py-0.5 font-semibold">
            {label}
          </span>
        ))}
        <span>{formatName(format)}</span>
        <span>{LEVELS[difficulty]}</span>
        {durationMinutes && <span>{durationText(durationMinutes)}</span>}
      </p>
      <div className="absolute top-3 right-3 z-10">
        <SaveButton id={resource.id} title={title} />
      </div>
    </article>
  );
}
