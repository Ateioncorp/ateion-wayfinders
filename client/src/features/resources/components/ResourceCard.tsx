import { Lock } from "lucide-react";
import Link from "next/link";
import { LEVELS, formatName } from "../labels";
import type { ResourceCard as Card } from "../types";
import { SaveButton } from "./SaveButton";
import { Thumbnail } from "./Thumbnail";

export function ResourceCard({ resource }: { resource: Card }) {
  const { slug, title, format, difficulty, sourceName, tier } = resource;
  const by = sourceName ?? resource.creators[0];
  return (
    <article className="group relative flex h-full flex-col">
      <Thumbnail resource={resource} />
      <h3 className="mt-3 line-clamp-2 text-lg leading-snug sm:text-xl">
        {/* The link covers the whole card; the save button sits above it. */}
        <Link
          href={`/resources/${slug}`}
          className="decoration-art-clay decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0 after:rounded-xl"
        >
          {title}
        </Link>
      </h3>
      {by && <p className="mt-1 text-sm font-semibold text-primary">{by}</p>}
      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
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
      </p>
      <div className="absolute top-3 right-3 z-10">
        <SaveButton id={resource.id} title={title} />
      </div>
    </article>
  );
}
