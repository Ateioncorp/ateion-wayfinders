"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { CheckboxField, SelectField, TextareaField } from "@/components/ui/field";
import { useCurrentUser } from "@/lib/session";
import {
  addResourceLink,
  archiveResource,
  publishResource,
  removeResourceLink,
  setHandpicked,
  setResourceQualityLabels,
  setRights,
  transitionResource,
} from "../api";
import {
  useAdminChange,
  useAdminResource,
  useQualityLabels,
  useResourceLinks,
  useResourceStep,
} from "../hooks";
import { adminKeys } from "../keys";
import { RIGHTS } from "../labels";
import type { AdminResource } from "../types";
import { Options } from "./Options";
import { ResourceForm } from "./ResourceForm";
import { ResourcePicker } from "./ResourcePicker";
import { StatusBadge } from "./StatusBadge";

function RightsPanel({ resource }: { resource: AdminResource }) {
  const [rightsStatus, setStatus] = useState(resource.rightsStatus);
  const [rightsNotes, setNotes] = useState(resource.rightsNotes ?? "");
  const save = useResourceStep((body: { rightsStatus: string; rightsNotes: string }) =>
    setRights(resource.id, body),
  );
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({ rightsStatus, rightsNotes });
      }}
    >
      <h2 className="text-2xl">Rights check</h2>
      <SelectField
        label="Result"
        value={rightsStatus}
        hint="Anything but “Cleared” takes a live resource offline at once."
        onChange={(event) => setStatus(event.target.value)}
      >
        <Options from={RIGHTS} />
      </SelectField>
      <TextareaField
        label="What you checked"
        rows={3}
        maxLength={1000}
        value={rightsNotes}
        onChange={(event) => setNotes(event.target.value)}
      />
      <FormError message={save.error?.message} />
      <Button type="submit" variant="outline" disabled={save.isPending}>
        Save the rights check
      </Button>
    </form>
  );
}

const TRANSITIONS: Record<
  string,
  { toStatus: string; label: string; permission: string }[]
> = {
  draft: [
    { toStatus: "in_review", label: "Send to review", permission: "resource:edit" },
    { toStatus: "archived", label: "Archive", permission: "resource:publish" },
  ],
  in_review: [
    { toStatus: "rights_check", label: "Start rights check", permission: "resource:review" },
    { toStatus: "draft", label: "Send back to draft", permission: "resource:review" },
    { toStatus: "archived", label: "Archive", permission: "resource:publish" },
  ],
  rights_check: [
    { toStatus: "approved", label: "Approve", permission: "resource:review" },
    { toStatus: "draft", label: "Send back to draft", permission: "resource:review" },
    { toStatus: "archived", label: "Archive", permission: "resource:publish" },
  ],
  approved: [
    { toStatus: "published", label: "Publish", permission: "resource:publish" },
    { toStatus: "archived", label: "Archive", permission: "resource:publish" },
  ],
  published: [{ toStatus: "archived", label: "Archive", permission: "resource:publish" }],
  archived: [],
};

function WorkflowPanel({
  resource,
  permissions,
}: {
  resource: AdminResource;
  permissions: string[];
}) {
  const [note, setNote] = useState("");
  const transitions = (TRANSITIONS[resource.workflowStatus] ?? []).filter((one) =>
    permissions.includes(one.permission),
  );
  const move = useResourceStep((body: { toStatus: string; note?: string | null }) =>
    transitionResource(resource.id, body),
  );
  if (transitions.length === 0) return null;
  return (
    <section className="space-y-4">
      <h2 className="text-2xl">Workflow</h2>
      <TextareaField
        label="Note (optional)"
        rows={2}
        maxLength={1000}
        hint="Saved with the status change in the audit trail."
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <FormError message={move.error?.message} />
      <div className="flex flex-wrap gap-2">
        {transitions.map((one) => (
          <Button
            key={one.toStatus}
            variant={one.toStatus === "archived" ? "outline" : "default"}
            size="sm"
            disabled={move.isPending}
            onClick={() => {
              if (
                one.toStatus === "archived" &&
                resource.workflowStatus === "published" &&
                !window.confirm("Take this offline for everyone?")
              ) {
                return;
              }
              move.mutate(
                { toStatus: one.toStatus, note: note.trim() || null },
                { onSuccess: () => setNote("") },
              );
            }}
          >
            {one.label}
          </Button>
        ))}
      </div>
    </section>
  );
}

function QualityLabelsPanel({ resource }: { resource: AdminResource }) {
  const { data: labels = [], isPending, isError } = useQualityLabels();
  const [selected, setSelected] = useState<string[]>(() =>
    resource.qualityLabels.map((label) => label.id),
  );
  const save = useResourceStep((ids: string[]) =>
    setResourceQualityLabels(resource.id, ids),
  );
  if (isPending) return <p role="status">Loading the quality labels</p>;
  if (isError) return <p role="alert">The quality labels did not load.</p>;
  const offered = labels.filter(
    (label) => label.isActive || selected.includes(label.id),
  );
  return (
    <section className="max-w-2xl space-y-4">
      <h2 className="text-2xl">Quality labels</h2>
      <p className="text-muted-foreground">
        Short notes shown to learners on the resource card, such as “Exam-ready”.
      </p>
      {offered.length === 0 ? (
        <p className="text-muted-foreground">No quality labels exist yet.</p>
      ) : (
        <fieldset>
          <legend className="sr-only">Quality labels</legend>
          <div className="space-y-2">
            {offered.map((label) => (
              <CheckboxField
                key={label.id}
                label={label.isActive ? label.name : `${label.name} (inactive)`}
                checked={selected.includes(label.id)}
                onChange={(event) =>
                  setSelected((now) =>
                    event.target.checked
                      ? [...now, label.id]
                      : now.filter((one) => one !== label.id),
                  )
                }
              />
            ))}
          </div>
        </fieldset>
      )}
      <FormError message={save.error?.message} />
      <div className="flex items-center gap-3">
        <Button
          size="sm"
          variant="outline"
          disabled={save.isPending}
          onClick={() => save.mutate(selected)}
        >
          Save quality labels
        </Button>
        {save.isSuccess && (
          <p role="status" className="text-sm font-semibold">
            Saved
          </p>
        )}
      </div>
    </section>
  );
}

function ResourceLinksPanel({
  resource,
  canEdit,
}: {
  resource: AdminResource;
  canEdit: boolean;
}) {
  const { data: links = [], isPending, isError, refetch } = useResourceLinks(resource.id);
  const [target, setTarget] = useState<{ id: string; title: string } | null>(null);
  const [relation, setRelation] = useState<"related" | "interdisciplinary">("related");
  const [whyText, setWhyText] = useState("");
  const add = useAdminChange(
    (body: { toResourceId: string; relation: "related" | "interdisciplinary"; whyText?: string | null }) =>
      addResourceLink(resource.id, body),
    adminKeys.resourceLinks(resource.id),
  );
  const remove = useAdminChange(
    (linkId: string) => removeResourceLink(resource.id, linkId),
    adminKeys.resourceLinks(resource.id),
  );

  if (isPending) return <p role="status">Loading the linked resources</p>;
  if (isError) {
    return (
      <StateMessage
        isError
        title="The linked resources did not load"
        action={<Button onClick={() => void refetch()}>Load them again</Button>}
      />
    );
  }
  const canAdd =
    target !== null && (relation !== "interdisciplinary" || whyText.trim().length >= 3);
  return (
    <section className="max-w-2xl space-y-4">
      <h2 className="text-2xl">Linked resources</h2>
      <p className="text-muted-foreground">
        Connect related resources, or explain why one crosses into another subject.
      </p>
      {links.length === 0 ? (
        <p className="text-muted-foreground">No links yet.</p>
      ) : (
        <ul className="divide-y border-y">
          {links.map((link) => (
            <li key={link.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-48 flex-1">
                <p className="font-semibold break-words">{link.toResource.title}</p>
                <p className="text-sm text-muted-foreground">
                  {link.relation === "interdisciplinary" ? "Crosses subjects" : "Related"}
                  {link.whyText && ` · ${link.whyText}`}
                </p>
              </div>
              {canEdit && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm(`Remove the link to "${link.toResource.title}"?`))
                      remove.mutate(link.id);
                  }}
                >
                  Remove
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <FormError message={(add.error ?? remove.error)?.message} />
      {canEdit && (
        <div className="space-y-3 rounded-lg border bg-card p-4">
          <h3 className="font-semibold">
            {target ? `Link to: ${target.title}` : "Pick a resource to link"}
          </h3>
          {target ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setTarget(null)}>
                Choose another
              </Button>
            </div>
          ) : (
            <ResourcePicker
              excludeIds={[resource.id, ...links.map((link) => link.toResource.id)]}
              pickLabel="Link"
              onPick={setTarget}
            />
          )}
          <SelectField
            label="How are they connected?"
            value={relation}
            onChange={(event) =>
              setRelation(event.target.value as "related" | "interdisciplinary")
            }
          >
            <option value="related">Related</option>
            <option value="interdisciplinary">Crosses subjects</option>
          </SelectField>
          <TextareaField
            label={
              relation === "interdisciplinary"
                ? "Why does this link cross subjects?"
                : "Note (optional)"
            }
            rows={2}
            maxLength={300}
            required={relation === "interdisciplinary"}
            value={whyText}
            onChange={(event) => setWhyText(event.target.value)}
          />
          <Button
            size="sm"
            disabled={!canAdd || add.isPending}
            onClick={() => {
              if (!target) return;
              add.mutate(
                {
                  toResourceId: target.id,
                  relation,
                  whyText: whyText.trim() || null,
                },
                {
                  onSuccess: () => {
                    setTarget(null);
                    setWhyText("");
                    setRelation("related");
                  },
                },
              );
            }}
          >
            Add link
          </Button>
        </div>
      )}
    </section>
  );
}

function PublishPanel({ resource }: { resource: AdminResource }) {
  const publish = useResourceStep(() => publishResource(resource.id));
  const archive = useResourceStep(() => archiveResource(resource.id));
  const feature = useResourceStep((on: boolean) => setHandpicked(resource.id, on));
  const isLive = resource.workflowStatus === "published";
  const isBusy = publish.isPending || archive.isPending || feature.isPending;
  return (
    <section className="space-y-4">
      <h2 className="text-2xl">{isLive ? "This is live" : "Publish"}</h2>
      {!isLive && (
        <p className="text-muted-foreground">
          Open the link yourself first. Publishing records today as the day it was checked.
        </p>
      )}
      <FormError message={(publish.error ?? archive.error ?? feature.error)?.message} />
      <div className="flex flex-wrap gap-3">
        {!isLive && (
          <Button disabled={isBusy} onClick={() => publish.mutate(undefined)}>
            Publish
          </Button>
        )}
        {isLive && (
          <Button
            variant="outline"
            disabled={isBusy}
            onClick={() => feature.mutate(!resource.isHandpicked)}
          >
            {resource.isHandpicked ? "Remove from Handpicked" : "Add to Handpicked"}
          </Button>
        )}
        {resource.workflowStatus !== "archived" && (
          <Button
            variant="outline"
            disabled={isBusy}
            onClick={() => {
              if (!isLive || window.confirm("Take this offline for everyone?"))
                archive.mutate(undefined);
            }}
          >
            Archive
          </Button>
        )}
      </div>
    </section>
  );
}

export function ResourceEditor({ id }: { id: string }) {
  const { user } = useCurrentUser();
  const { data: resource, isPending, isError, refetch } = useAdminResource(id);
  const can = (permission: string) => user?.permissions.includes(permission) ?? false;

  if (isPending) return <p role="status">Loading the resource</p>;
  if (isError) {
    return (
      <StateMessage
        isError
        title="This resource did not load"
        action={<Button onClick={() => void refetch()}>Load it again</Button>}
      />
    );
  }
  const isLive = resource.workflowStatus === "published";
  const mayEdit = can("resource:edit") && (!isLive || can("resource:publish"));
  return (
    <>
      <PageHeader title={resource.title}>
        {isLive && (
          <Link
            href={`/resources/${resource.slug}`}
            className="py-2 font-semibold underline underline-offset-4"
          >
            See it on the site
          </Link>
        )}
      </PageHeader>
      <div className="mt-4 flex flex-wrap gap-2">
        <StatusBadge value={resource.workflowStatus} />
        <StatusBadge value={resource.rightsStatus} />
      </div>
      <div className="mt-10 grid gap-14 xl:grid-cols-[1.6fr_1fr]">
        {mayEdit ? (
          <div>
            {isLive && (
              <p className="mb-6 rounded-md bg-muted px-4 py-3">
                Changing the link, the licence, the cost or Premium takes this offline until the
                rights are checked again.
              </p>
            )}
            <ResourceForm resource={resource} />
          </div>
        ) : (
          <div className="space-y-4">
            <p className="whitespace-pre-line">{resource.summary ?? "No summary yet."}</p>
            <a
              href={resource.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block break-all underline underline-offset-4"
            >
              {resource.externalUrl}
            </a>
          </div>
        )}
        <div className="space-y-12">
          <WorkflowPanel resource={resource} permissions={user?.permissions ?? []} />
          {can("resource:review") && (
            // The key refills the form when an edit has reset the rights.
            <RightsPanel key={resource.rightsStatus} resource={resource} />
          )}
          {can("resource:publish") && <PublishPanel resource={resource} />}
        </div>
      </div>
      <div className="mt-14 space-y-12">
        {can("resource:edit") && (
          <QualityLabelsPanel
            key={resource.qualityLabels.map((label) => label.id).join(",")}
            resource={resource}
          />
        )}
        <ResourceLinksPanel resource={resource} canEdit={can("resource:edit")} />
      </div>
    </>
  );
}

export function NewResource() {
  const router = useRouter();
  return (
    <>
      <PageHeader
        title="Add a resource"
        intro="It starts as a draft. A rights check comes before it can go live."
      />
      <div className="mt-9 max-w-3xl">
        <ResourceForm onSaved={({ id }) => router.push(`/admin/resources/${id}`)} />
      </div>
    </>
  );
}
