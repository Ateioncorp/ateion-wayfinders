"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";
import { reportBrokenLink } from "../api";
import { LEVELS, durationText, formatName, languageName } from "../labels";
import type { ResourceDetail } from "../types";

const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-6 border-b py-3 last:border-0">
      <dt className="text-muted-foreground">{name}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  );
}

/** The facts about a resource, with the two ways to tell us something is wrong with it. */
export function ResourceFacts({ resource }: { resource: ResourceDetail }) {
  const report = useMutation({ mutationFn: reportBrokenLink });
  const { licence, lastVerifiedAt, durationMinutes, slug } = resource;
  return (
    <>
      <dl>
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
    </>
  );
}
