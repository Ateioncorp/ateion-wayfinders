"use client";

import { useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pager } from "@/components/shared/Pager";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/field";
import { useAnalytics, useZeroResults } from "../hooks";

const day = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border bg-card p-5">
      <p className="font-display text-4xl tabular-nums">{value.toLocaleString("en-IN")}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

export function AdminAnalyticsPage() {
  const [days, setDays] = useState(30);
  const [page, setPage] = useState(1);
  const overview = useAnalytics(days);
  const zeroResults = useZeroResults({ page, pageSize: 20 });

  return (
    <>
      <PageHeader
        title="Analytics"
        intro="Aggregate counts only. Nothing here identifies a person or shows an individual search."
      />

      <div className="mt-8 max-w-xs">
        <SelectField
          label="Time range"
          value={String(days)}
          onChange={(event) => setDays(Number(event.target.value))}
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </SelectField>
      </div>

      {overview.isPending ? (
        <p role="status" className="mt-8">
          Loading the overview
        </p>
      ) : overview.isError || !overview.data ? (
        <StateMessage
          isError
          title="The analytics did not load"
          action={<Button onClick={() => void overview.refetch()}>Load it again</Button>}
        />
      ) : (
        <div className="mt-8 space-y-10">
          <section aria-labelledby="resources-stats">
            <h2 id="resources-stats" className="text-2xl">
              Resources
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Stat label="Total resources" value={overview.data.resources.total} />
              <Stat label="Published" value={overview.data.resources.published} />
              <Stat
                label="Published Premium"
                value={overview.data.resources.premiumPublished}
              />
            </div>
          </section>

          <section aria-labelledby="people-stats">
            <h2 id="people-stats" className="text-2xl">
              People
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Stat label="Accounts" value={overview.data.people.totalUsers} />
              <Stat label="Waitlist total" value={overview.data.people.waitlistTotal} />
              <Stat label={`Waitlist joined in ${days} days`} value={overview.data.people.waitlistNew} />
            </div>
          </section>

          <section aria-labelledby="access-stats">
            <h2 id="access-stats" className="text-2xl">
              Access
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Stat label="Active entitlements" value={overview.data.access.activeEntitlements} />
              <Stat label="Active beta members" value={overview.data.access.activeBetaMembers} />
            </div>
          </section>

          <section aria-labelledby="search-stats">
            <h2 id="search-stats" className="text-2xl">
              Searches with no results
            </h2>
            <p className="mt-2 text-muted-foreground">
              {overview.data.searches.zeroResultCount} in the last {days} days.
            </p>
            {overview.data.searches.topZeroResultQueries.length > 0 && (
              <ul className="mt-4 max-w-xl divide-y border-y">
                {overview.data.searches.topZeroResultQueries.map((row) => (
                  <li key={row.query} className="flex justify-between gap-4 py-2">
                    <span className="break-words">{row.query}</span>
                    <span className="font-semibold tabular-nums">{row.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <section aria-labelledby="zero-results" className="mt-14">
        <h2 id="zero-results" className="text-2xl">
          Recent searches with no results
        </h2>
        {zeroResults.isPending ? (
          <p role="status" className="mt-4">
            Loading searches
          </p>
        ) : zeroResults.isError ? (
          <StateMessage
            isError
            title="The searches did not load"
            action={<Button onClick={() => void zeroResults.refetch()}>Load them again</Button>}
          />
        ) : zeroResults.data.items.length === 0 ? (
          <StateMessage title="No searches with zero results yet" />
        ) : (
          <>
            <ul className="mt-4 border-t">
              {zeroResults.data.items.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 border-b py-3"
                >
                  <span className="break-words">{row.queryText || "(empty search)"}</span>
                  <span className="text-sm text-muted-foreground">
                    {day.format(new Date(row.createdAt))}
                  </span>
                </li>
              ))}
            </ul>
            <Pager
              page={zeroResults.data.page}
              totalPages={zeroResults.data.totalPages}
              onPage={setPage}
            />
          </>
        )}
      </section>
    </>
  );
}
