"use client";

import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pager } from "@/components/shared/Pager";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import { useCurrentUser } from "@/lib/session";
import {
  grantUserRole,
  reactivateUser,
  resetUserMfa,
  revokeUserRole,
  suspendUser,
} from "../api";
import { useAdminChange, useAdminUsers } from "../hooks";
import { adminKeys } from "../keys";
import type { AdminUser, StaffRole } from "../types";

const STAFF_ROLES: { value: StaffRole; label: string; can: string }[] = [
  { value: "editor", label: "Editor", can: "Writes resources, collections, pathways and quality labels" },
  { value: "reviewer", label: "Reviewer", can: "Approves or sends back resources in review" },
  { value: "admin", label: "Admin", can: "Publishes, and runs reports, the waitlist, beta and analytics" },
  { value: "super_admin", label: "Super admin", can: "Everything, including plans, Premium access and people" },
];
const roleLabel = (role: string) =>
  STAFF_ROLES.find(({ value }) => value === role)?.label ?? "Learner";

const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

function UserRow({ person, isYou }: { person: AdminUser; isYou: boolean }) {
  const [newRole, setNewRole] = useState("");
  const key = adminKeys.users();
  const give = useAdminChange((role: StaffRole) => grantUserRole(person.id, role), key);
  const remove = useAdminChange((role: StaffRole) => revokeUserRole(person.id, role), key);
  const status = useAdminChange(
    () => (person.status === "active" ? suspendUser(person.id) : reactivateUser(person.id)),
    key,
  );
  const resetMfa = useAdminChange(() => resetUserMfa(person.id), key);

  const heldStaffRoles = STAFF_ROLES.filter(({ value }) => person.roles.includes(value));
  const available = STAFF_ROLES.filter(({ value }) => !person.roles.includes(value));
  const error = give.error ?? remove.error ?? status.error ?? resetMfa.error;
  const busy = give.isPending || remove.isPending || status.isPending || resetMfa.isPending;

  return (
    <li className="space-y-3 border-b py-5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="font-semibold">{person.displayName}</p>
        {isYou && <span className="text-sm text-muted-foreground">This is you</span>}
        {person.status === "suspended" && (
          <span className="text-sm font-semibold text-destructive">Suspended</span>
        )}
      </div>
      <p className="text-sm break-words text-muted-foreground">
        {person.email} · joined {day.format(new Date(person.createdAt))}
        {person.lastLoginAt && ` · last signed in ${day.format(new Date(person.lastLoginAt))}`} ·
        two-step verification {person.mfaEnabled ? "on" : "off"}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm">Roles:</span>
        {heldStaffRoles.length === 0 && <span className="text-sm">Learner</span>}
        {heldStaffRoles.map(({ value, label }) => (
          <span
            key={value}
            className="inline-flex items-center gap-1 rounded-md border bg-card py-0.5 pr-1 pl-2 text-sm"
          >
            {label}
            {!isYou && (
              <button
                type="button"
                aria-label={`Remove ${label} from ${person.displayName}`}
                disabled={busy}
                className="rounded px-1.5 font-semibold text-muted-foreground hover:text-foreground disabled:opacity-50"
                onClick={() => {
                  if (window.confirm(`Remove the ${label} role from ${person.email}?`))
                    remove.mutate(value);
                }}
              >
                ×
              </button>
            )}
          </span>
        ))}
      </div>

      {isYou ? (
        <p className="text-sm text-muted-foreground">
          You cannot change your own roles or account. Ask another super admin.
        </p>
      ) : (
        <div className="flex flex-wrap items-end gap-3">
          {person.status === "active" && available.length > 0 && (
            <>
              <SelectField
                label="Give a role"
                value={newRole}
                onChange={(event) => setNewRole(event.target.value)}
              >
                <option value="">Choose a role</option>
                {available.map(({ value, label, can }) => (
                  <option key={value} value={value}>
                    {label}: {can}
                  </option>
                ))}
              </SelectField>
              <Button
                size="sm"
                disabled={!newRole || busy}
                onClick={() => {
                  const role = STAFF_ROLES.find(({ value }) => value === newRole);
                  if (!role) return;
                  if (window.confirm(`Give the ${role.label} role to ${person.email}?`))
                    give.mutate(role.value, { onSuccess: () => setNewRole("") });
                }}
              >
                Give role
              </Button>
            </>
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => {
              const suspending = person.status === "active";
              const question = suspending
                ? `Suspend ${person.email}? They are signed out everywhere and cannot sign in until you reactivate them.`
                : `Reactivate ${person.email}? They can sign in again.`;
              if (window.confirm(question)) status.mutate(undefined);
            }}
          >
            {person.status === "active" ? "Suspend account" : "Reactivate account"}
          </Button>
          {person.mfaEnabled && (
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    `Reset two-step verification for ${person.email}? They are signed out everywhere and must set it up again.`,
                  )
                )
                  resetMfa.mutate(undefined);
              }}
            >
              Reset two-step verification
            </Button>
          )}
        </div>
      )}
      <FormError message={error?.message} />
    </li>
  );
}

export function AdminUsersPage() {
  const { user: me } = useCurrentUser();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");

  const query = {
    page,
    pageSize: 20,
    ...(search && { search }),
    ...(role && { role }),
    ...(status && { status }),
  };
  const { data, isPending, isError, refetch } = useAdminUsers(query);

  return (
    <>
      <PageHeader
        title="Users and roles"
        intro="Give or remove staff roles, suspend accounts and reset two-step verification. Every change is saved in the audit log."
      />
      <form
        className="mt-8 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_11rem_10rem_auto]"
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
          label="Role"
          value={role}
          onChange={(event) => {
            setPage(1);
            setRole(event.target.value);
          }}
        >
          <option value="">Any</option>
          <option value="learner">{roleLabel("learner")}</option>
          {STAFF_ROLES.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Account"
          value={status}
          onChange={(event) => {
            setPage(1);
            setStatus(event.target.value);
          }}
        >
          <option value="">Any</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </SelectField>
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

      {isPending ? (
        <p role="status" className="mt-8">
          Loading users
        </p>
      ) : isError ? (
        <StateMessage
          isError
          title="The users did not load"
          action={<Button onClick={() => void refetch()}>Load them again</Button>}
        />
      ) : data.items.length === 0 ? (
        <StateMessage title="No users match" />
      ) : (
        <>
          <p role="status" className="mt-8 text-muted-foreground">
            {data.totalRecords} found
          </p>
          <ul className="mt-2 border-t">
            {data.items.map((person) => (
              <UserRow key={person.id} person={person} isYou={person.id === me?.id} />
            ))}
          </ul>
          <Pager page={data.page} totalPages={data.totalPages} onPage={setPage} />
        </>
      )}
    </>
  );
}
