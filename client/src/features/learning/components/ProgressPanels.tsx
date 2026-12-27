"use client";

import Link from "next/link";
import { Pager } from "@/components/shared/Pager";
import { ResourceCard } from "@/features/resources/components/ResourceCard";
import { useNotes, useProgress } from "@/features/resources/hooks/useLibrary";

const STATUS_LABEL: Record<string, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
};

export function ProgressPanel({
  page,
  onPage,
}: {
  page: number;
  onPage: (page: number) => void;
}) {
  const { data, isPending, isError, refetch } = useProgress(page);
  if (isPending) return <p role="status">Loading your progress</p>;
  if (isError) return <button onClick={() => void refetch()}>Load it again</button>;
  if (data.items.length === 0) {
    return <p className="text-muted-foreground">Open a resource and mark where you are.</p>;
  }
  return (
    <>
      <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {data.items.map((item) => (
          <li key={item.resource.id}>
            <ResourceCard resource={item.resource} />
            <p className="mt-2 text-sm font-semibold">
              {STATUS_LABEL[item.status] ?? item.status}
            </p>
            {item.note && <p className="text-sm text-muted-foreground">{item.note}</p>}
          </li>
        ))}
      </ul>
      <Pager page={data.page} totalPages={data.totalPages} onPage={onPage} />
    </>
  );
}

export function NotesPanel({
  page,
  onPage,
}: {
  page: number;
  onPage: (page: number) => void;
}) {
  const { data, isPending, isError, refetch } = useNotes(page);
  if (isPending) return <p role="status">Loading your notes</p>;
  if (isError) return <button onClick={() => void refetch()}>Load it again</button>;
  if (data.items.length === 0) {
    return <p className="text-muted-foreground">Notes you write on resources will appear here.</p>;
  }
  return (
    <>
      <ul className="space-y-6">
        {data.items.map((item) => (
          <li key={item.resource.id} className="border-b pb-5">
            <Link
              href={`/resources/${item.resource.slug}`}
              className="font-display text-2xl underline-offset-4 hover:underline"
            >
              {item.resource.title}
            </Link>
            <p className="mt-2 whitespace-pre-line text-lg">{item.note}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {STATUS_LABEL[item.status] ?? item.status} ·{" "}
              {new Date(item.updatedAt).toLocaleDateString("en-IN")}
            </p>
          </li>
        ))}
      </ul>
      <Pager page={data.page} totalPages={data.totalPages} onPage={onPage} />
    </>
  );
}
