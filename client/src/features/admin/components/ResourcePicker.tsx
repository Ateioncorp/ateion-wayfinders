"use client";

import { useState } from "react";
import { Field } from "@/components/ui/field";
import { useResourceList } from "../hooks";

interface PickableResource {
  id: string;
  title: string;
}

/** Searches the admin resource list and hands back the chosen row. */
export function ResourcePicker({
  onPick,
  excludeIds = [],
  pickLabel = "Add",
}: {
  onPick: (resource: PickableResource) => void;
  excludeIds?: string[];
  pickLabel?: string;
}) {
  const [search, setSearch] = useState("");
  const { data, isPending, isError } = useResourceList({ page: 1, pageSize: 30, search });

  return (
    <div className="rounded-lg border bg-card p-4">
      <Field
        label="Find a resource"
        type="search"
        placeholder="Title, source or link"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {isPending ? (
        <p role="status" className="mt-3 text-sm">
          Loading resources
        </p>
      ) : isError ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          The resources did not load.
        </p>
      ) : data.items.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No resources match.</p>
      ) : (
        <ul className="mt-3 max-h-64 divide-y overflow-y-auto">
          {data.items.map((resource) => {
            const added = excludeIds.includes(resource.id);
            return (
              <li key={resource.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 text-sm">
                  <span className="block font-semibold break-words">{resource.title}</span>
                  <span className="text-muted-foreground">{resource.workflowStatus}</span>
                </span>
                <button
                  type="button"
                  disabled={added}
                  onClick={() => onPick({ id: resource.id, title: resource.title })}
                  className="shrink-0 rounded-md border px-3 py-1.5 text-sm font-semibold disabled:opacity-50"
                >
                  {added ? "Added" : pickLabel}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
