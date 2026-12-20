"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader, pageWidth } from "@/components/shared/PageHeader";
import { SignInGate } from "@/components/shared/SignInGate";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { ApiRequestError } from "@/lib/apiClient";
import {
  useCollection,
  useDeleteCollection,
  useRenameCollection,
  useToggleInCollection,
} from "../hooks/useLibrary";
import type { CollectionDetail, ResourceCard as Card } from "../types";
import { ResourceCard } from "./ResourceCard";
import { ResourceGridSkeleton } from "./ResourceGrid";

function Item({ collectionId, resource }: { collectionId: string; resource: Card }) {
  const toggle = useToggleInCollection(resource.id);
  return (
    <li className="flex flex-col">
      <ResourceCard resource={resource} />
      <Button
        variant="ghost"
        size="sm"
        className="mt-2 -ml-4 self-start"
        aria-label={`Remove ${resource.title} from this collection`}
        disabled={toggle.isPending}
        onClick={() => toggle.mutate({ id: collectionId, add: false })}
      >
        Remove from collection
      </Button>
    </li>
  );
}

function Rename({ collection, onDone }: { collection: CollectionDetail; onDone: () => void }) {
  const [title, setTitle] = useState(collection.title);
  const rename = useRenameCollection(collection.id);
  return (
    <form
      className="mt-6 flex max-w-xl flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        rename.mutate(title, { onSuccess: onDone });
      }}
    >
      <div className="min-w-60 flex-1">
        <Field
          label="Name"
          required
          maxLength={200}
          value={title}
          error={rename.error?.message}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>
      <Button type="submit" disabled={rename.isPending}>
        Save name
      </Button>
    </form>
  );
}

function Collection({ id }: { id: string }) {
  const router = useRouter();
  const { data: collection, isPending, error, refetch } = useCollection(id);
  const remove = useDeleteCollection(id);
  const [isRenaming, setIsRenaming] = useState(false);

  if (isPending) return <ResourceGridSkeleton />;
  if (error) {
    const isMissing = error instanceof ApiRequestError && error.status < 500 && error.status > 0;
    return (
      <StateMessage
        isError
        title={isMissing ? "We could not find that collection" : "This collection did not load"}
        action={
          isMissing ? (
            <Link href="/library?tab=collections" className={buttonVariants()}>
              Back to your collections
            </Link>
          ) : (
            <Button onClick={() => void refetch()}>Load it again</Button>
          )
        }
      />
    );
  }
  return (
    <>
      <PageHeader title={collection.title}>
        <Button variant="outline" size="sm" onClick={() => setIsRenaming(!isRenaming)}>
          Rename
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={remove.isPending}
          onClick={() => {
            if (window.confirm(`Delete "${collection.title}"? The resources stay in the library.`))
              remove.mutate(undefined, {
                onSuccess: () => router.push("/library?tab=collections"),
              });
          }}
        >
          Delete
        </Button>
      </PageHeader>
      {isRenaming && <Rename collection={collection} onDone={() => setIsRenaming(false)} />}
      <FormError message={remove.error?.message} />
      {collection.items.length === 0 ? (
        <StateMessage
          title="This collection is empty"
          description="Open a resource and choose “Add to a collection”."
          action={
            <Link href="/explore" className={buttonVariants()}>
              Explore the library
            </Link>
          }
        />
      ) : (
        <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
          {collection.items.map((resource) => (
            <Item key={resource.id} collectionId={id} resource={resource} />
          ))}
        </ul>
      )}
    </>
  );
}

export function CollectionPage({ id }: { id: string }) {
  return (
    <SignInGate title="Log in to see your collections">
      {() => (
        <div className={pageWidth}>
          <Link
            href="/library?tab=collections"
            className="mb-4 inline-block py-1 font-semibold underline underline-offset-4"
          >
            All collections
          </Link>
          <Collection id={id} />
        </div>
      )}
    </SignInGate>
  );
}
