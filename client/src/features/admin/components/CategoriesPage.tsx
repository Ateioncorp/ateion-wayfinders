"use client";

import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { CheckboxField, Field, SelectField } from "@/components/ui/field";
import { createCategory, deleteCategory, updateCategory } from "../api";
import { useAdminCategories, useAdminChange } from "../hooks";
import { adminKeys } from "../keys";
import type { AdminCategory, CategoryBody } from "../types";

interface CategoryFormProps {
  category?: AdminCategory;
  parents: AdminCategory[];
  onDone: () => void;
}

function CategoryForm({ category, parents, onDone }: CategoryFormProps) {
  const [values, setValues] = useState<CategoryBody>({
    name: category?.name ?? "",
    description: category?.description ?? "",
    parentId: category?.parentId ?? null,
    sortOrder: category?.sortOrder ?? 0,
    isLive: category?.isLive ?? true,
  });
  const save = useAdminChange(
    (body: CategoryBody) => (category ? updateCategory(category.id, body) : createCategory(body)),
    adminKeys.categories(),
  );
  const set = (change: Partial<CategoryBody>) => setValues((now) => ({ ...now, ...change }));
  return (
    <form
      className="my-4 max-w-xl space-y-4 rounded-lg border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(values, { onSuccess: onDone });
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
      <Field
        label="Opening question"
        hint="Shown on the landing page when someone picks this subject."
        maxLength={500}
        value={values.description ?? ""}
        onChange={(event) => set({ description: event.target.value })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Inside"
          value={values.parentId ?? ""}
          onChange={(event) => set({ parentId: event.target.value || null })}
        >
          <option value="">Top level</option>
          {parents
            .filter(({ id }) => id !== category?.id)
            .map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
        </SelectField>
        <Field
          label="Position"
          hint="Lower numbers come first."
          type="number"
          min={0}
          max={10000}
          value={values.sortOrder}
          onChange={(event) => set({ sortOrder: Number(event.target.value) })}
        />
      </div>
      <CheckboxField
        label="Open. Untick to show it as coming soon."
        checked={values.isLive}
        onChange={(event) => set({ isLive: event.target.checked })}
      />
      <FormError message={save.error?.message} />
      <div className="flex gap-3">
        <Button type="submit" size="sm" disabled={save.isPending}>
          Save category
        </Button>
        <Button variant="outline" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function CategoriesPage() {
  const { data: categories, isPending, isError, refetch } = useAdminCategories();
  const [editing, setEditing] = useState<string>();
  const remove = useAdminChange(deleteCategory, adminKeys.categories());

  if (isPending) return <p role="status">Loading the categories</p>;
  if (isError) {
    return (
      <StateMessage
        isError
        title="The categories did not load"
        action={<Button onClick={() => void refetch()}>Load them again</Button>}
      />
    );
  }
  const parents = categories.filter(({ parentId }) => parentId === null);
  const close = () => setEditing(undefined);
  const row = (category: AdminCategory) => (
    <li key={category.id} className={category.parentId ? "ml-6 border-b sm:ml-10" : "border-b"}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
        <p className="min-w-48 flex-1">
          <span className="font-semibold">{category.name}</span>
          <span className="block text-sm text-muted-foreground">
            {category.resourceCount === 1 ? "1 resource" : `${category.resourceCount} resources`}
            {!category.isLive && ", coming soon"}
          </span>
        </p>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Edit ${category.name}`}
          onClick={() => setEditing(category.id)}
        >
          Edit
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Delete ${category.name}`}
          disabled={remove.isPending}
          onClick={() => {
            if (window.confirm(`Delete "${category.name}"?`)) remove.mutate(category.id);
          }}
        >
          Delete
        </Button>
      </div>
      {editing === category.id && (
        <CategoryForm category={category} parents={parents} onDone={close} />
      )}
    </li>
  );

  return (
    <>
      <PageHeader title="Categories" intro="Two levels: a subject and its sub-categories.">
        <Button onClick={() => setEditing("new")}>Add a category</Button>
      </PageHeader>
      {editing === "new" && <CategoryForm parents={parents} onDone={close} />}
      <div className="mt-6">
        <FormError message={remove.error?.message} />
      </div>
      <ul className="mt-4 border-t">
        {parents.flatMap((parent) => [
          row(parent),
          ...categories.filter(({ parentId }) => parentId === parent.id).map(row),
        ])}
      </ul>
    </>
  );
}
