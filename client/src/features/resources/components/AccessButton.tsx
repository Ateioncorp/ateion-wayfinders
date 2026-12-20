"use client";

import { ExternalLink, Lock } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { useAccess } from "../hooks/useResources";
import { accessNote } from "../labels";
import type { ResourceDetail } from "../types";

/** Says where the button leads and what it costs there. Premium without access shows a lock. */
export function AccessButton({ resource }: { resource: ResourceDetail }) {
  const isPremium = resource.tier === "premium";
  const { data } = useAccess(resource.slug, isPremium);
  const link = resource.externalUrl ?? data?.externalUrl;
  const source = resource.sourceName ?? "the original site";

  if (!link) {
    return (
      <div className="rounded-lg bg-night p-6 text-night-foreground">
        <p className="flex items-center gap-2.5 font-display text-2xl">
          <Lock aria-hidden className="size-5 text-premium" />
          Part of Premium
        </p>
        <p className="mt-2 text-night-muted">
          Premium is not open yet. You can join the waitlist; it charges nothing.
        </p>
        <Link href="/premium" className={buttonVariants({ variant: "premium", className: "mt-5" })}>
          See Premium
        </Link>
      </div>
    );
  }
  return (
    <div>
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants({ className: "h-14 w-full px-8 text-lg sm:w-auto" })}
      >
        <span className="truncate">Open at {source}</span>
        <ExternalLink aria-hidden className="size-5 shrink-0" />
      </a>
      <p className="mt-3 max-w-md text-muted-foreground">
        {accessNote(resource.accessType, source)}
      </p>
    </div>
  );
}
