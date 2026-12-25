"use client";

import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { CheckboxField, Field, TextareaField } from "@/components/ui/field";
import {
  createAdminCollection,
  deleteAdminCollection,
  setAdminCollectionItems,
  updateAdminCollection,
} from "../api";
import { useAdminChange, useAdminCollection, useAdminCollections } from "../hooks";
import { adminKeys } from "../keys";
import type { AdminCollectionDetail, AdminCollectionRow } from "../types";
import { ResourcePicker } from "./ResourcePicker";

interface CollectionValues {
  title: string;
  description: string;
  isFeatured: boolean;
  featuredRank: string;
}

function CollectionForm({
  collection,
  onDone,
}: {
  collection?: AdminCollectionRow;
  onDone: () => void;
}) {
  const [values, setValues] = useState<CollectionValues>({
    title: collection?.title ?? "",
    description: collection?.description ?? "",
    isFeatured: collection?.isFeatured ?? false,
    featuredRank: collection?.featuredRank?.toString() ?? "",
  });
  const save = useAdminChange(
    (body: CollectionValues) => {
      const payload = {
        title: body.title,
        description: body.description || null,
        isFeatured: body.isFeatured,
        featuredRank: body.featuredRank ? Number(body.featuredRank) : null,
      };
      return collection
        ? updateAdminCollection(collection.id, payload)
        : createAdminCollection(payload);
    },
    adminKeys.adminCollections(),
  );
  const set = (change: Partial<CollectionValues>) =>
    setValues((now) => ({ ...now, ...change }));

  return (
    <form
      className="my-4 max-w-xl space-y-4 rounded-lg border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(values, { onSuccess: onDone });
      }}
    >
      <Field
        label="Title"
        required
        minLength={2}
        maxLength={200}
        value={values.title}
        onChange={(event) => set({ title: event.target.value })}
      />
      <TextareaField
        label="Description"
        rows={3}
        maxLength={1000}
        value={values.description}
        onChange={(event) => set({ description: event.target.value })}
      />
      <CheckboxField
        label="Feature on the public collections page"
        checked={values.isFeatured}
        onChange={(event) => set({ isFeatured: event.target.checked })}
      />
      <Field
        label="Featured order (optional)"
        hint="Lower numbers come first. Leave empty to sort by title."
        type="number"
        min={1}
        max={999}
        value={values.featuredRank}
        onChange={(event) => set({ featuredRank: event.target.value })}
      />
      <FormError message={save.error?.message} />
      <div className="flex gap-3">
        <Button type="submit" size="sm" disabled={save.isPending}>
          Save collection
        </Button>
        <Button variant="outline" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function ItemsEditor({ collectionId }: { collectionId: string }) {
  const { data, isPending, isError, refetch } = useAdminCollection(collectionId);
  if (isPending) return <p role="status">Loading the collection items</p>;
  if (isError || !data) {
    return (
      <StateMessage
        isError
        title="The collection did not load"
        action={<Button onClick={() => void refetch()}>Load it again</Button>}
      />
    );
  }
  return <LoadedItemsEditor detail={data} />;
}

function LoadedItemsEditor({ detail }: { detail: AdminCollectionDetail }) {
  const [items, setItems] = useState(() =>
    detail.items.map(({ resource }) => ({ id: resource.id, title: resource.title })),
  );
  const save = useAdminChange(
    (ids: string[]) => setAdminCollectionItems(detail.id, ids),
    adminKeys.adminCollections(),
  );
  const move = (index: number, by: number) =>
    setItems((now) => {
      const target = index + by;
      if (target < 0 || target >= now.length) return now;
      const next = [...now];
      const [one] = next.splice(index, 1);
      if (one) next.splice(target, 0, one);
      return next;
    });

  return (
    <div className="my-4 space-y-4 rounded-lg border bg-card p-5">
      <h3 className="text-xl">Items in {detail.title}</h3>
      {items.length === 0 ? (
        <p className="text-muted-foreground">No resources yet. Add one below.</p>
      ) : (
        <ol className="divide-y">
          {items.map((item, index) => (
            <li key={item.id} className="flex flex-wrap items-center gap-2 py-2">
              <span className="min-w-0 flex-1 text-sm font-semibold break-words">
                {index + 1}. {item.title}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                Up
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={index === items.length - 1}
                onClick={() => move(index, 1)}
              >
                Down
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setItems((now) => now.filter((one) => one.id !== item.id))}
              >
                Remove
              </Button>
            </li>
          ))}
        </ol>
      )}
      <ResourcePicker
        excludeIds={items.map(({ id }) => id)}
        pickLabel="Add to collection"
        onPick={(resource) => setItems((now) => [...now, { id: resource.id, title: resource.title }])}
      />
      <FormError message={save.error?.message} />
      {save.isSuccess && (
        <p role="status" className="text-sm font-semibold">
          Items saved
        </p>
      )}
      <Button
        disabled={save.isPending}
        onClick={() => save.mutate(items.map(({ id }) => id))}
      >
        Save items
      </Button>
    </div>
  );
}

export function AdminCollectionsPage() {
  const { data: collections = [], isPending, isError, refetch } = useAdminCollections();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string>();
  const [managing, setManaging] = useState<string>();
  const remove = useAdminChange(deleteAdminCollection, adminKeys.adminCollections());

  if (isPending) return <p role="status">Loading the curated collections</p>;
  if (isError) {
    return (
      <StateMessage
        isError
        title="The collections did not load"
        action={<Button onClick={() => void refetch()}>Load them again</Button>}
      />
    );
  }
  return (
    <>
      <PageHeader
        title="Curated collections"
        intro="Public sets of resources for the team. People's personal collections live in their own library."
      >
        <Button onClick={() => setCreating((open) => !open)}>Add a collection</Button>
      </PageHeader>
      {creating && <CollectionForm onDone={() => setCreating(false)} />}
      <FormError message={remove.error?.message} />
      {collections.length === 0 ? (
        <StateMessage title="No curated collections yet" />
      ) : (
        <ul className="mt-8 border-t">
          {collections.map((collection) => (
            <li key={collection.id} className="border-b">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
                <div className="min-w-48 flex-1">
                  <p className="font-semibold">
                    {collection.title}
                    {collection.isFeatured && " · Featured"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    /collections/{collection.slug} ·{" "}
                    {collection._count.collectionItems === 1
                      ? "1 item"
                      : `${collection._count.collectionItems} items`}
                    {collection.featuredRank !== null && ` · order ${collection.featuredRank}`}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setManaging(managing === collection.id ? undefined : collection.id)}
                >
                  {managing === collection.id ? "Close items" : "Manage items"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Edit ${collection.title}`}
                  onClick={() => setEditing(editing === collection.id ? undefined : collection.id)}
                >
                  Edit
                </Button>
                {collection.slug !== "handpicked" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${collection.title}`}
                    disabled={remove.isPending}
                    onClick={() => {
                      if (window.confirm(`Delete "${collection.title}"?`)) remove.mutate(collection.id);
                    }}
                  >
                    Delete
                  </Button>
                )}
              </div>
              {editing === collection.id && (
                <CollectionForm collection={collection} onDone={() => setEditing(undefined)} />
              )}
              {managing === collection.id && <ItemsEditor collectionId={collection.id} />}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
