"use client";

import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pager } from "@/components/shared/Pager";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import { deleteWaitlistEntry, inviteWaitlistEntry } from "../api";
import { useAdminChange, useAdminPlans, useAdminWaitlist } from "../hooks";
import { adminKeys } from "../keys";
import type { WaitlistAdminRow } from "../types";

const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

function WaitlistRow({ entry }: { entry: WaitlistAdminRow }) {
  const invite = useAdminChange(
    () => inviteWaitlistEntry(entry.id),
    adminKeys.waitlist(),
  );
  const remove = useAdminChange(
    () => deleteWaitlistEntry(entry.id),
    adminKeys.waitlist(),
  );
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b py-4">
      <div className="min-w-48 flex-1">
        <p className="font-semibold break-words">{entry.email}</p>
        <p className="text-sm text-muted-foreground">
          {entry.plan.name} · joined {day.format(new Date(entry.createdAt))}
          {entry.invitedAt
            ? ` · invited ${day.format(new Date(entry.invitedAt))}`
            : " · not invited"}
          {entry.user && ` · has an account as ${entry.user.displayName}`}
        </p>
      </div>
      {!entry.invitedAt && (
        <Button
          variant="outline"
          size="sm"
          disabled={invite.isPending}
          onClick={() => invite.mutate(undefined)}
        >
          Send invite
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        disabled={remove.isPending}
        onClick={() => {
          if (window.confirm(`Remove ${entry.email} from the waitlist?`)) remove.mutate(undefined);
        }}
      >
        Remove
      </Button>
      <FormError message={(invite.error ?? remove.error)?.message} />
    </li>
  );
}

export function AdminWaitlistPage() {
  const { data: plans = [] } = useAdminPlans();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [invited, setInvited] = useState("");
  const [planId, setPlanId] = useState("");

  const query = {
    page,
    pageSize: 20,
    ...(search && { search }),
    ...(invited && { invited }),
    ...(planId && { planId }),
  };
  const { data, isPending, isError, refetch } = useAdminWaitlist(query);

  return (
    <>
      <PageHeader
        title="Waitlist"
        intro="People waiting for Premium. An invitation is sent once and marks the entry as invited."
      />
      <form
        className="mt-8 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_9rem_10rem_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setSearch(searchInput);
        }}
      >
        <Field
          label="Email"
          type="search"
          maxLength={120}
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <SelectField
          label="Invited"
          value={invited}
          onChange={(event) => {
            setPage(1);
            setInvited(event.target.value);
          }}
        >
          <option value="">Any</option>
          <option value="yes">Invited</option>
          <option value="no">Not yet</option>
        </SelectField>
        <SelectField
          label="Plan"
          value={planId}
          onChange={(event) => {
            setPage(1);
            setPlanId(event.target.value);
          }}
        >
          <option value="">Any</option>
          {plans.map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.name}
            </option>
          ))}
        </SelectField>
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

      {isPending ? (
        <p role="status" className="mt-8">
          Loading the waitlist
        </p>
      ) : isError ? (
        <StateMessage
          isError
          title="The waitlist did not load"
          action={<Button onClick={() => void refetch()}>Load it again</Button>}
        />
      ) : data.items.length === 0 ? (
        <StateMessage title="No waitlist entries match" />
      ) : (
        <>
          <p role="status" className="mt-8 text-muted-foreground">
            {data.totalRecords} found
          </p>
          <ul className="mt-2 border-t">
            {data.items.map((entry) => (
              <WaitlistRow key={entry.id} entry={entry} />
            ))}
          </ul>
          <Pager page={data.page} totalPages={data.totalPages} onPage={setPage} />
        </>
      )}
    </>
  );
}
