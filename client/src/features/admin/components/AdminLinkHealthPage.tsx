"use client";

import { useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pager } from "@/components/shared/Pager";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/field";
import { useLinkHealth } from "../hooks";
import { StatusBadge } from "./StatusBadge";

const LINK_STATUSES: Record<string, string> = {
  unknown: "Not checked yet",
  ok: "Working",
  broken: "Broken",
  redirected: "Redirected",
};

const day = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

export function AdminLinkHealthPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const query = { page, pageSize: 20, ...(status && { status }) };
  const { data, isPending, isError, refetch } = useLinkHealth(query);

  return (
    <>
      <PageHeader
        title="Link health"
        intro="The latest result from the link checker. Broken links are listed first so they can be fixed or archived."
      />
      <div className="mt-8 max-w-xs">
        <SelectField
          label="Link status"
          value={status}
          onChange={(event) => {
            setPage(1);
            setStatus(event.target.value);
          }}
        >
          <option value="">Any</option>
          {Object.entries(LINK_STATUSES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      </div>

      {isPending ? (
        <p role="status" className="mt-8">
          Loading link health
        </p>
      ) : isError ? (
        <StateMessage
          isError
          title="The link health list did not load"
          action={<Button onClick={() => void refetch()}>Load it again</Button>}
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
              <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b py-4">
                <div className="min-w-48 flex-1">
                  <a
                    href={row.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold break-words underline underline-offset-4"
                  >
                    {row.title}
                  </a>
                  <p className="text-sm text-muted-foreground">
                    {LINK_STATUSES[row.linkStatus] ?? row.linkStatus}
                    {row.linkFailCount > 0 &&
                      ` · ${row.linkFailCount} failed ${row.linkFailCount === 1 ? "check" : "checks"}`}
                    {row.linkCheckedAt &&
                      ` · checked ${day.format(new Date(row.linkCheckedAt))}`}
                  </p>
                </div>
                <StatusBadge value={row.workflowStatus} />
              </li>
            ))}
          </ul>
          <Pager page={data.page} totalPages={data.totalPages} onPage={setPage} />
        </>
      )}
    </>
  );
}
