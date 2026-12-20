"use client";

import { FolderPlus } from "lucide-react";
import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { Button } from "@/components/ui/button";
import { CheckboxField, Field } from "@/components/ui/field";
import { useCollections, useCreateCollection, useToggleInCollection } from "../hooks/useLibrary";

/** Shown to signed-in people: tick the collections this resource belongs in. */
export function CollectionMenu({ resourceId }: { resourceId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const { data: collections = [], isPending } = useCollections();
  const toggle = useToggleInCollection(resourceId);
  const create = useCreateCollection(resourceId);

  return (
    <div className="w-full">
      <Button variant="outline" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        <FolderPlus aria-hidden className="size-5" />
        Add to a collection
      </Button>
      {isOpen && (
        <div className="mt-3 max-w-md space-y-4 rounded-lg border bg-card p-5">
          {isPending ? (
            <p role="status">Loading your collections</p>
          ) : (
            collections.map(({ id, title: name, resourceIds }) => (
              <CheckboxField
                key={id}
                label={name}
                checked={resourceIds.includes(resourceId)}
                disabled={toggle.isPending}
                onChange={(event) => toggle.mutate({ id, add: event.target.checked })}
              />
            ))
          )}
          <form
            className="space-y-3 not-first:border-t not-first:pt-4"
            onSubmit={(event) => {
              event.preventDefault();
              create.mutate(title, { onSuccess: () => setTitle("") });
            }}
          >
            <Field
              label="New collection"
              required
              maxLength={200}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
            <Button type="submit" size="sm" disabled={create.isPending}>
              Create and add
            </Button>
          </form>
          <FormError message={(toggle.error ?? create.error)?.message} />
        </div>
      )}
    </div>
  );
}
