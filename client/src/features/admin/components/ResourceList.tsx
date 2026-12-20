"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pager } from "@/components/shared/Pager";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/lib/session";
import { useResourceList } from "../hooks";
import { FORMATS, RIGHTS, STATUSES } from "../labels";
import { Options } from "./Options";
import { StatusBadge } from "./StatusBadge";

const FILTERS = ["search", "status", "rights"] as const;

export function ResourceList() {
  const router = useRouter();
  const params = useSearchParams();
  const { user } = useCurrentUser();
  const query = {
    page: Math.max(1, Number(params.get("page")) || 1),
    ...Object.fromEntries(FILTERS.map((name) => [name, params.get(name) ?? ""])),
  } as Record<"search" | "status" | "rights", string> & { page: number };
  const { data, isPending, isError, refetch } = useResourceList(query);

  const go = (change: object) => {
    const next = Object.entries({ ...query, page: 1, ...change }).filter(([, value]) => value);
    router.push(`/admin/resources?${new URLSearchParams(next.map(([k, v]) => [k, String(v)]))}`);
  };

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
          <p role="status" className="mt-8 text-muted-foreground">
            {data.totalRecords} found
          </p>
          <ul className="mt-2 border-t">
            {data.items.map((row) => (
              <li key={row.id} className="border-b">
                <Link
                  href={`/admin/resources/${row.id}`}
                  className="grid gap-x-6 gap-y-2 py-4 hover:bg-accent sm:grid-cols-[1fr_auto] sm:items-center sm:px-3"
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
