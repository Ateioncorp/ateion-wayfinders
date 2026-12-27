"use client";

import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { CheckboxField, Field, TextareaField } from "@/components/ui/field";
import { createQualityLabel, deleteQualityLabel, updateQualityLabel } from "../api";
import { useAdminChange, useQualityLabels } from "../hooks";
import { adminKeys } from "../keys";
import type { QualityLabel } from "../types";

function LabelForm({ label, onDone }: { label?: QualityLabel; onDone: () => void }) {
  const [name, setName] = useState(label?.name ?? "");
  const [description, setDescription] = useState(label?.description ?? "");
  const [isActive, setIsActive] = useState(label?.isActive ?? true);
  const save = useAdminChange(
    (body: { name: string; description: string; isActive: boolean }) =>
      label
        ? updateQualityLabel(label.id, {
            name: body.name,
            description: body.description || null,
            isActive: body.isActive,
          })
        : createQualityLabel({ name: body.name, description: body.description || null }),
    adminKeys.qualityLabels(),
  );
  return (
    <form
      className="my-4 max-w-xl space-y-4 rounded-lg border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({ name, description, isActive }, { onSuccess: onDone });
      }}
    >
      <Field
        label="Name"
        required
        minLength={2}
        maxLength={120}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <TextareaField
        label="Description"
        rows={2}
        maxLength={500}
        hint="What this label tells a learner about the resource."
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      {label && (
        <CheckboxField
          label="Active. Inactive labels stay on old resources but are not offered."
          checked={isActive}
          onChange={(event) => setIsActive(event.target.checked)}
        />
      )}
      <FormError message={save.error?.message} />
      <div className="flex gap-3">
        <Button type="submit" size="sm" disabled={save.isPending}>
          Save label
        </Button>
        <Button variant="outline" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function QualityLabelsPage() {
  const { data: labels = [], isPending, isError, refetch } = useQualityLabels();
  const [editing, setEditing] = useState<string>();
  const remove = useAdminChange(deleteQualityLabel, adminKeys.qualityLabels());

  if (isPending) return <p role="status">Loading the quality labels</p>;
  if (isError) {
    return (
      <StateMessage
        isError
        title="The quality labels did not load"
        action={<Button onClick={() => void refetch()}>Load them again</Button>}
      />
    );
  }
  return (
    <>
      <PageHeader
        title="Quality labels"
        intro="Short notes on why a resource is worth your time: for example “Exam-ready” or “Project build”."
      >
        <Button onClick={() => setEditing("new")}>Add a label</Button>
      </PageHeader>
      {editing === "new" && <LabelForm onDone={() => setEditing(undefined)} />}
      <FormError message={remove.error?.message} />
      {labels.length === 0 ? (
        <StateMessage title="No quality labels yet" />
      ) : (
        <ul className="mt-8 border-t">
          {labels.map((label) => (
            <li key={label.id} className="border-b">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
                <div className="min-w-48 flex-1">
                  <p className="font-semibold">
                    {label.name}
                    {!label.isActive && " (inactive)"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {label._count.resources === 1
                      ? "1 resource"
                      : `${label._count.resources} resources`}
                    {label.description && ` · ${label.description}`}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Edit ${label.name}`}
                  onClick={() => setEditing(label.id)}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${label.name}`}
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm(`Delete "${label.name}"?`)) remove.mutate(label.id);
                  }}
                >
                  Delete
                </Button>
              </div>
              {editing === label.id && (
                <LabelForm label={label} onDone={() => setEditing(undefined)} />
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
