"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { FORMATS, durationText } from "../labels";
import type { ResourceCard } from "../types";

interface ThumbnailProps {
  resource: Pick<ResourceCard, "thumbnailUrl" | "format" | "durationMinutes">;
  className?: string;
}

/** The real picture of a video. Anything without one gets a plain tile with its format. */
export function Thumbnail({ resource, className }: ThumbnailProps) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const { thumbnailUrl, format, durationMinutes } = resource;
  const { icon: Icon, name } = FORMATS[format] ?? FORMATS.other!;

  return (
    <div className={cn("relative aspect-video overflow-hidden rounded-xl bg-secondary", className)}>
      {thumbnailUrl && thumbnailUrl !== failedUrl ? (
        // A plain img: these must come straight from their host, not be copied by our server.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnailUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(thumbnailUrl)}
          className="size-full object-cover"
        />
      ) : (
        <div className="grid size-full place-content-center justify-items-center gap-1.5 text-secondary-foreground">
          <Icon aria-hidden className="size-7" />
          <span className="text-sm font-semibold">{name}</span>
        </div>
      )}
      {durationMinutes && (
        <span className="absolute right-2 bottom-2 rounded bg-stage/85 px-1.5 py-0.5 text-xs font-semibold text-white tabular-nums">
          {durationText(durationMinutes)}
        </span>
      )}
    </div>
  );
}
