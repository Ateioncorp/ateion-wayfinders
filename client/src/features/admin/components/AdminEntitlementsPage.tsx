"use client";

import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pager } from "@/components/shared/Pager";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import {
  grantAdminEntitlement,
  revokeAdminEntitlement,
} from "../api";
import {
  useAdminChange,
  useAdminEntitlements,
  useAdminPlans,
} from "../hooks";
import { adminKeys } from "../keys";
import type { AdminEntitlement } from "../types";

const STATUSES = ["active", "expired", "revoked"] as const;
const SOURCES = ["payment", "beta_cohort", "institution_code", "admin_grant"] as const;

const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

function GrantForm({ onDone }: { onDone: () => void }) {
  const { data: plans = [] } = useAdminPlans();
  const [email, setEmail] = useState("");
  const [planId, setPlanId] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const grant = useAdminChange(
    (body: { email: string; planId: string; endsAt?: string | null }) =>
      grantAdminEntitlement(body),
    adminKeys.entitlements(),
  );

  return (
    <form
      className="my-4 max-w-xl space-y-4 rounded-lg border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        grant.mutate(
          {
            email,
            planId,
            endsAt: endsAt ? new Date(`${endsAt}T23:59:59.999Z`).toISOString() : null,
          },
          {
            onSuccess: () => {
              setEmail("");
              setEndsAt("");
              onDone();
            },
          },
        );
      }}
    >
      <h3 className="text-xl">Grant Premium access</h3>
      <Field
        label="Account email"
        type="email"
        required
        maxLength={254}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <SelectField
        label="Plan"
        required
        value={planId}
        onChange={(event) => setPlanId(event.target.value)}
      >
        <option value="">Choose a plan</option>
        {plans
          .filter((plan) => plan.isActive)
          .map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.name}
            </option>
          ))}
      </SelectField>
      <Field
        label="Ends on (optional)"
        type="date"
        hint="Leave empty for access that does not expire."
        value={endsAt}
        onChange={(event) => setEndsAt(event.target.value)}
      />
      <FormError message={grant.error?.message} />
      <div className="flex gap-3">
        <Button type="submit" size="sm" disabled={grant.isPending}>
          Grant access
        </Button>
        <Button variant="outline" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function EntitlementRow({ entitlement }: { entitlement: AdminEntitlement }) {
  const revoke = useAdminChange(
    () => revokeAdminEntitlement(entitlement.id),
    adminKeys.entitlements(),
  );
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b py-4">
      <div className="min-w-48 flex-1">
        <p className="font-semibold">
          {entitlement.user.displayName} · {entitlement.plan.name}
        </p>
        <p className="text-sm break-words text-muted-foreground">
          {entitlement.user.email} · {entitlement.source} · {entitlement.status} · starts{" "}
          {day.format(new Date(entitlement.startsAt))}
          {entitlement.endsAt && ` · ends ${day.format(new Date(entitlement.endsAt))}`}
        </p>
      </div>
      {entitlement.status === "active" && (
        <Button
          variant="outline"
          size="sm"
          disabled={revoke.isPending}
          onClick={() => {
            if (window.confirm(`Revoke ${entitlement.plan.name} from ${entitlement.user.email}?`))
              revoke.mutate(undefined);
          }}
        >
          Revoke
        </Button>
      )}
      <FormError message={revoke.error?.message} />
    </li>
  );
}

export function AdminEntitlementsPage() {
  const { data: plans = [] } = useAdminPlans();
  const [granting, setGranting] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [planId, setPlanId] = useState("");

  const query = {
    page,
    pageSize: 20,
    ...(search && { search }),
    ...(status && { status }),
    ...(source && { source }),
    ...(planId && { planId }),
  };
  const { data, isPending, isError, refetch } = useAdminEntitlements(query);

  return (
    <>
      <PageHeader
        title="Entitlements"
        intro="Who has Premium access and why. Access is checked on every request, not just shown here."
      >
        <Button onClick={() => setGranting((open) => !open)}>Grant access</Button>
      </PageHeader>
      {granting && <GrantForm onDone={() => setGranting(false)} />}
      <form
        className="mt-8 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_9rem_10rem_10rem_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setSearch(searchInput);
        }}
      >
        <Field
          label="Name or email"
          type="search"
          maxLength={120}
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <SelectField
          label="Status"
          value={status}
          onChange={(event) => {
            setPage(1);
            setStatus(event.target.value);
          }}
        >
          <option value="">Any</option>
          {STATUSES.map((one) => (
            <option key={one} value={one}>
              {one}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Source"
          value={source}
          onChange={(event) => {
            setPage(1);
            setSource(event.target.value);
          }}
        >
          <option value="">Any</option>
          {SOURCES.map((one) => (
            <option key={one} value={one}>
              {one}
            </option>
          ))}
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
          Loading entitlements
        </p>
      ) : isError ? (
        <StateMessage
          isError
          title="The entitlements did not load"
          action={<Button onClick={() => void refetch()}>Load them again</Button>}
        />
      ) : data.items.length === 0 ? (
        <StateMessage title="No entitlements match" />
      ) : (
        <>
          <p role="status" className="mt-8 text-muted-foreground">
            {data.totalRecords} found
          </p>
          <ul className="mt-2 border-t">
            {data.items.map((entitlement) => (
              <EntitlementRow key={entitlement.id} entitlement={entitlement} />
            ))}
          </ul>
          <Pager page={data.page} totalPages={data.totalPages} onPage={setPage} />
        </>
      )}
    </>
  );
}
