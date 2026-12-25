"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pager } from "@/components/shared/Pager";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { CheckboxField, Field, SelectField } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/lib/session";
import { bulkEditResources } from "../api";
import { useAdminChange, useQualityLabels, useResourceList } from "../hooks";
import { adminKeys } from "../keys";
import { FORMATS, LEVELS, RIGHTS, STATUSES } from "../labels";
import { Options } from "./Options";
import { StatusBadge } from "./StatusBadge";

const FILTERS = ["search", "status", "rights"] as const;

interface BulkChanges {
  difficulty?: string;
  language?: string;
  format?: string;
  tags?: string[];
  qualityLabelIds?: string[];
}

function BulkEditPanel({ ids, onDone }: { ids: string[]; onDone: () => void }) {
  const { data: labels = [], isPending: labelsPending } = useQualityLabels();
  const [difficulty, setDifficulty] = useState("");
  const [language, setLanguage] = useState("");
  const [format, setFormat] = useState("");
  const [tags, setTags] = useState("");
  const [labelIds, setLabelIds] = useState<string[]>([]);
  const [labelsTouched, setLabelsTouched] = useState(false);
  const save = useAdminChange(
    (body: { ids: string[]; changes: BulkChanges }) => bulkEditResources(body),
    adminKeys.resources(),
  );

  const changes: BulkChanges = {};
  if (difficulty) changes.difficulty = difficulty;
  if (language.trim()) changes.language = language.trim();
  if (format) changes.format = format;
  const tagList = tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  if (tagList.length > 0) changes.tags = tagList;
  if (labelsTouched) changes.qualityLabelIds = labelIds;
  const hasChanges = Object.keys(changes).length > 0;

  return (
    <form
      className="my-6 space-y-5 rounded-lg border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!hasChanges) return;
        save.mutate({ ids, changes }, { onSuccess: onDone });
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">
          Edit {ids.length} {ids.length === 1 ? "resource" : "resources"}
        </h2>
        <Button variant="outline" size="sm" onClick={onDone}>
          Clear selection
        </Button>
      </div>
      <p className="text-muted-foreground">
        Only the fields you choose are changed. Live resources can only be bulk edited by someone
        who can publish.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Level"
          value={difficulty}
          onChange={(event) => setDifficulty(event.target.value)}
        >
          <option value="">Leave unchanged</option>
          <Options from={LEVELS} />
        </SelectField>
        <SelectField
          label="Format"
          value={format}
          onChange={(event) => setFormat(event.target.value)}
        >
          <option value="">Leave unchanged</option>
          <Options from={FORMATS} />
        </SelectField>
        <Field
          label="Language code"
          maxLength={3}
          placeholder="Leave empty to keep"
          hint="For example en or hi."
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
        />
        <Field
          label="Tags"
          placeholder="Leave empty to keep"
          hint="Separate tags with commas."
          value={tags}
          onChange={(event) => setTags(event.target.value)}
        />
      </div>
      <fieldset>
        <legend className="mb-2 text-[0.9375rem] font-semibold">Quality labels</legend>
        {labelsPending ? (
          <p role="status" className="text-sm">
            Loading labels
          </p>
        ) : labels.length === 0 ? (
          <p className="text-sm text-muted-foreground">No quality labels exist yet.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {labels.map((label) => (
              <CheckboxField
                key={label.id}
                label={label.isActive ? label.name : `${label.name} (inactive)`}
                checked={labelIds.includes(label.id)}
                onChange={(event) => {
                  setLabelsTouched(true);
                  setLabelIds((now) =>
                    event.target.checked
                      ? [...now, label.id]
                      : now.filter((id) => id !== label.id),
                  );
                }}
              />
            ))}
          </div>
        )}
        {labelsTouched && (
          <p className="mt-2 text-sm text-muted-foreground">
            These labels replace the labels on all selected resources.
          </p>
        )}
      </fieldset>
      <FormError message={save.error?.message} />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!hasChanges || save.isPending}>
          Apply to {ids.length} selected
        </Button>
        {!hasChanges && (
          <p className="text-sm text-muted-foreground">Choose at least one change.</p>
        )}
      </div>
    </form>
  );
}

export function ResourceList() {
  const router = useRouter();
  const params = useSearchParams();
  const { user } = useCurrentUser();
  const [selected, setSelected] = useState<string[]>([]);
  const query = {
    page: Math.max(1, Number(params.get("page")) || 1),
    ...Object.fromEntries(FILTERS.map((name) => [name, params.get(name) ?? ""])),
  } as Record<"search" | "status" | "rights", string> & { page: number };
  const { data, isPending, isError, refetch } = useResourceList(query);

  const go = (change: object) => {
    const next = Object.entries({ ...query, page: 1, ...change }).filter(([, value]) => value);
    router.push(`/admin/resources?${new URLSearchParams(next.map(([k, v]) => [k, String(v)]))}`);
  };
  const toggle = (id: string, checked: boolean) =>
    setSelected((now) => (checked ? [...now, id] : now.filter((one) => one !== id)));

  return (
    <>
      <PageHeader title="Resources">
        {user?.permissions.includes("resource:edit") && (
          <Link href="/admin/resources/new" className={buttonVariants()}>
            Add a resource
          </Link>
        )}
      </PageHeader>
      <form
        className="mt-8 grid items-end gap-4 sm:grid-cols-[1fr_11rem_11rem_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          go({ search: String(new FormData(event.currentTarget).get("search")) });
        }}
      >
        <Field
          key={query.search}
          label="Title, source or link"
          name="search"
          type="search"
          defaultValue={query.search}
        />
        <SelectField
          label="Status"
          value={query.status}
          onChange={(event) => go({ status: event.target.value })}
        >
          <option value="">Any</option>
          <Options
            from={{ draft: STATUSES.draft!, published: "Live", archived: STATUSES.archived! }}
          />
        </SelectField>
        <SelectField
          label="Rights"
          value={query.rights}
          onChange={(event) => go({ rights: event.target.value })}
        >
          <option value="">Any</option>
          <Options from={RIGHTS} />
        </SelectField>
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

      {selected.length > 0 && user?.permissions.includes("resource:edit") && (
        <BulkEditPanel ids={selected} onDone={() => setSelected([])} />
      )}

      {isPending ? (
        <div role="status" className="mt-8 space-y-3">
          <span className="sr-only">Loading resources</span>
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : isError ? (
        <StateMessage
          isError
          title="The resources did not load"
          action={<Button onClick={() => void refetch()}>Load them again</Button>}
        />
      ) : data.items.length === 0 ? (
        <StateMessage title="No resources match" />
      ) : (
        <>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-muted-foreground">
              {data.totalRecords} found
              {selected.length > 0 && ` · ${selected.length} selected`}
            </p>
            {user?.permissions.includes("resource:edit") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setSelected((now) => [
                    ...new Set([...now, ...data.items.map((row) => row.id)]),
                  ])
                }
              >
                Select all on this page
              </Button>
            )}
          </div>
          <ul className="mt-2 border-t">
            {data.items.map((row) => (
              <li key={row.id} className="flex items-center gap-3 border-b">
                {user?.permissions.includes("resource:edit") && (
                  <input
                    type="checkbox"
                    aria-label={`Select ${row.title}`}
                    className="mx-2 size-5 shrink-0 cursor-pointer accent-primary"
                    checked={selected.includes(row.id)}
                    onChange={(event) => toggle(row.id, event.target.checked)}
                  />
                )}
                <Link
                  href={`/admin/resources/${row.id}`}
                  className="grid min-w-0 flex-1 gap-x-6 gap-y-2 py-4 hover:bg-accent sm:grid-cols-[1fr_auto] sm:items-center sm:px-3"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold break-words">{row.title}</span>
                    <span className="block text-sm text-muted-foreground">
                      {FORMATS[row.format as keyof typeof FORMATS]}
                      {row.sourceName && ` from ${row.sourceName}`}
                    </span>
                  </span>
                  <span className="flex flex-wrap gap-2">
                    {row.tier === "premium" && <StatusBadge value="Premium" />}
                    <StatusBadge value={row.workflowStatus} />
                    <StatusBadge value={row.rightsStatus} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Pager page={data.page} totalPages={data.totalPages} onPage={(page) => go({ page })} />
        </>
      )}
    </>
  );
}
