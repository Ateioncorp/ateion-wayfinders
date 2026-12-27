"use client";

import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import {
  CheckboxField,
  Field,
  SelectField,
  TextareaField,
} from "@/components/ui/field";
import { createAdminPlan, updateAdminPlan } from "../api";
import { useAdminChange, useAdminPlans } from "../hooks";
import { adminKeys } from "../keys";
import type { PlanAdmin, PlanBody } from "../types";

const INTERVALS: Record<string, string> = { "": "One-time", month: "Monthly", year: "Yearly" };

interface PlanValues {
  code: string;
  name: string;
  description: string;
  priceRupees: string;
  currency: string;
  billingInterval: string;
  isPublic: boolean;
  isActive: boolean;
}

function fromPlan(plan?: PlanAdmin): PlanValues {
  return {
    code: plan?.code ?? "",
    name: plan?.name ?? "",
    description: plan?.description ?? "",
    priceRupees: plan ? String(plan.pricePaise / 100) : "",
    currency: plan?.currency ?? "INR",
    billingInterval: plan?.billingInterval ?? "",
    isPublic: plan?.isPublic ?? true,
    isActive: plan?.isActive ?? true,
  };
}

function PlanForm({ plan, onDone }: { plan?: PlanAdmin; onDone: () => void }) {
  const [values, setValues] = useState<PlanValues>(() => fromPlan(plan));
  const set = (change: Partial<PlanValues>) => setValues((now) => ({ ...now, ...change }));
  const save = useAdminChange(
    (body: PlanBody) => (plan ? updateAdminPlan(plan.id, body) : createAdminPlan(body)),
    adminKeys.plans(),
  );

  return (
    <form
      className="my-4 max-w-xl space-y-4 rounded-lg border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        const body: PlanBody = {
          name: values.name,
          description: values.description || null,
          pricePaise: Math.round(Number(values.priceRupees || "0") * 100),
          currency: values.currency,
          billingInterval: values.billingInterval
            ? (values.billingInterval as "month" | "year")
            : null,
          isPublic: values.isPublic,
          isActive: values.isActive,
          ...(plan ? {} : { code: values.code }),
        };
        save.mutate(body, { onSuccess: onDone });
      }}
    >
      <Field
        label="Name"
        required
        minLength={2}
        maxLength={120}
        value={values.name}
        onChange={(event) => set({ name: event.target.value })}
      />
      {!plan && (
        <Field
          label="Code"
          required
          hint="Lowercase letters, numbers and dashes. Cannot be changed later."
          pattern="[a-z0-9-]{2,40}"
          value={values.code}
          onChange={(event) => set({ code: event.target.value })}
        />
      )}
      <TextareaField
        label="Description"
        rows={2}
        maxLength={1000}
        value={values.description}
        onChange={(event) => set({ description: event.target.value })}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field
          label="Price"
          type="number"
          required
          min={0}
          step="0.01"
          value={values.priceRupees}
          onChange={(event) => set({ priceRupees: event.target.value })}
        />
        <Field
          label="Currency"
          required
          maxLength={3}
          value={values.currency}
          onChange={(event) => set({ currency: event.target.value.toUpperCase() })}
        />
        <SelectField
          label="Billing"
          value={values.billingInterval}
          onChange={(event) => set({ billingInterval: event.target.value })}
        >
          {Object.entries(INTERVALS).map(([value, label]) => (
            <option key={value || "one"} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      </div>
      <CheckboxField
        label="Show this plan publicly"
        checked={values.isPublic}
        onChange={(event) => set({ isPublic: event.target.checked })}
      />
      <CheckboxField
        label="Active. Switched-off plans cannot be granted or joined."
        checked={values.isActive}
        onChange={(event) => set({ isActive: event.target.checked })}
      />
      <FormError message={save.error?.message} />
      <div className="flex gap-3">
        <Button type="submit" size="sm" disabled={save.isPending}>
          Save plan
        </Button>
        <Button variant="outline" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function AdminPlansPage() {
  const { data: plans = [], isPending, isError, refetch } = useAdminPlans();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string>();

  if (isPending) return <p role="status">Loading the plans</p>;
  if (isError) {
    return (
      <StateMessage
        isError
        title="The plans did not load"
        action={<Button onClick={() => void refetch()}>Load them again</Button>}
      />
    );
  }
  return (
    <>
      <PageHeader
        title="Plans"
        intro="Prices and descriptions shown on the Premium page. Payments are not taken yet."
      >
        <Button onClick={() => setCreating((open) => !open)}>Add a plan</Button>
      </PageHeader>
      {creating && <PlanForm onDone={() => setCreating(false)} />}
      {plans.length === 0 ? (
        <StateMessage title="No plans yet" />
      ) : (
        <ul className="mt-8 border-t">
          {plans.map((plan) => (
            <li key={plan.id} className="border-b">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
                <div className="min-w-48 flex-1">
                  <p className="font-semibold">
                    {plan.name}
                    {!plan.isActive && " (inactive)"}
                    {!plan.isPublic && " (hidden)"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {plan.code} · {plan.currency} {(plan.pricePaise / 100).toLocaleString("en-IN")}
                    {plan.billingInterval ? ` / ${plan.billingInterval}` : ""} ·{" "}
                    {plan._count.entitlements} entitlements · {plan._count.waitlistEntries} waitlist
                    · {plan._count.betaCohorts} cohorts
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Edit ${plan.name}`}
                  onClick={() => setEditing(editing === plan.id ? undefined : plan.id)}
                >
                  {editing === plan.id ? "Close" : "Edit"}
                </Button>
              </div>
              {editing === plan.id && (
                <PlanForm plan={plan} onDone={() => setEditing(undefined)} />
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
