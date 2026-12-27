"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader, pageWidth } from "@/components/shared/PageHeader";
import { Pager } from "@/components/shared/Pager";
import { SignInGate } from "@/components/shared/SignInGate";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import type { Paginated } from "@/types/api";
import { GoalsPanel } from "@/features/learning/components/GoalsPanel";
import { EntitlementNotice } from "@/features/learning/components/EntitlementNotice";
import { NotesPanel, ProgressPanel } from "@/features/learning/components/ProgressPanels";
import {
  useClearHistory,
  useCollections,
  useCreateCollection,
  useHistory,
  useSaved,
} from "../hooks/useLibrary";
import type { ResourceCard } from "../types";
import { ResourceGrid, ResourceGridSkeleton } from "./ResourceGrid";

const TABS = [
  { id: "saved", label: "Saved" },
  { id: "collections", label: "Collections" },
  { id: "progress", label: "Progress" },
  { id: "notes", label: "Notes" },
  { id: "history", label: "History" },
  { id: "goals", label: "Goals" },
] as const;

const explore = (
  <Link href="/explore" className={buttonVariants()}>
    Explore the library
  </Link>
);

function ResourcePages({
  query,
  empty,
  onPage,
}: {
  query: UseQueryResult<Paginated<ResourceCard>>;
  empty: string;
  onPage: (page: number) => void;
}) {
  if (query.isPending) return <ResourceGridSkeleton />;
  if (query.isError) {
    return (
      <StateMessage
        isError
        title="This did not load"
        action={<Button onClick={() => void query.refetch()}>Load it again</Button>}
      />
    );
  }
  const { items, page, totalPages } = query.data;
  if (items.length === 0) return <StateMessage title={empty} action={explore} />;
  return (
    <>
      <ResourceGrid items={items} />
      <Pager page={page} totalPages={totalPages} onPage={onPage} />
    </>
  );
}

interface TabProps {
  page: number;
  onPage: (page: number) => void;
}

function Saved({ page, onPage }: TabProps) {
  return <ResourcePages query={useSaved(page)} empty="Nothing saved yet" onPage={onPage} />;
}

function History({ page, onPage }: TabProps) {
  const query = useHistory(page);
  const clear = useClearHistory();
  return (
    <>
      {query.data && query.data.totalRecords > 0 && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <p className="text-muted-foreground">Only you can see this.</p>
          <Button
            variant="outline"
            size="sm"
            disabled={clear.isPending}
            onClick={() => clear.mutate()}
          >
            Clear my history
          </Button>
        </div>
      )}
      <ResourcePages query={query} empty="Resources you open will appear here" onPage={onPage} />
    </>
  );
}

function Collections() {
  const { data: collections, isPending, isError, refetch } = useCollections();
  const create = useCreateCollection();
  const [title, setTitle] = useState("");

  if (isPending) return <ResourceGridSkeleton count={3} />;
  if (isError) {
    return (
      <StateMessage
        isError
        title="Your collections did not load"
        action={<Button onClick={() => void refetch()}>Load them again</Button>}
      />
    );
  }
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_20rem]">
      {collections.length === 0 ? (
        <p className="text-lg text-muted-foreground">
          No collections yet. Make one for a question, a project or a subject.
        </p>
      ) : (
        <ul>
          {collections.map(({ id, title: name, resourceIds }) => (
            <li key={id} className="border-b">
              <Link
                href={`/library/collections/${id}`}
                className="flex items-baseline justify-between gap-6 py-5 transition-[padding] duration-200 hover:pl-2"
              >
                <span className="min-w-0 font-display text-2xl break-words">{name}</span>
                <span className="shrink-0 text-muted-foreground">
                  {resourceIds.length === 1 ? "1 resource" : `${resourceIds.length} resources`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          create.mutate(title, { onSuccess: () => setTitle("") });
        }}
      >
        <Field
          label="New collection"
          required
          maxLength={200}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <FormError message={create.error?.message} />
        <Button type="submit" disabled={create.isPending}>
          Create collection
        </Button>
      </form>
    </div>
  );
}

export function LibraryPage() {
  const router = useRouter();
  const params = useSearchParams();
  const tab = TABS.find(({ id }) => id === params.get("tab"))?.id ?? "saved";
  const page = Math.max(1, Math.trunc(Number(params.get("page"))) || 1);
  const onPage = (next: number) => router.push(`/library?tab=${tab}&page=${next}`);

  return (
    <SignInGate
      title="Log in to see your library"
      description="Save resources, sort them into collections and pick up where you left off."
    >
      {() => (
        <div className={pageWidth}>
          <PageHeader title="Your library" />
          <EntitlementNotice />
          <nav aria-label="Library" className="mt-8 mb-10 border-b">
            <ul className="-mb-px flex gap-6 overflow-x-auto">
              {TABS.map(({ id, label }) => (
                <li key={id} className="shrink-0">
                  <Link
                    href={`/library?tab=${id}`}
                    aria-current={id === tab ? "page" : undefined}
                    className={cn(
                      "block border-b-3 border-transparent py-3 text-lg font-semibold text-muted-foreground hover:text-foreground",
                      id === tab && "border-art-clay text-foreground",
                    )}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {tab === "saved" && <Saved page={page} onPage={onPage} />}
          {tab === "collections" && <Collections />}
          {tab === "progress" && <ProgressPanel page={page} onPage={onPage} />}
          {tab === "notes" && <NotesPanel page={page} onPage={onPage} />}
          {tab === "history" && <History page={page} onPage={onPage} />}
          {tab === "goals" && <GoalsPanel />}
        </div>
      )}
    </SignInGate>
  );
}
