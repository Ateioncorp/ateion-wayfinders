"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { SelectField, TextareaField } from "@/components/ui/field";
import { useCurrentUser } from "@/lib/session";
import { archiveResource, publishResource, setHandpicked, setRights } from "../api";
import { useAdminResource, useResourceStep } from "../hooks";
import { RIGHTS } from "../labels";
import type { AdminResource } from "../types";
import { Options } from "./Options";
import { ResourceForm } from "./ResourceForm";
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
          {can("resource:review") && (
            // The key refills the form when an edit has reset the rights.
            <RightsPanel key={resource.rightsStatus} resource={resource} />
          )}
          {can("resource:publish") && <PublishPanel resource={resource} />}
        </div>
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
