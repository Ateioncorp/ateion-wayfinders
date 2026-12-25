"use client";

import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { CheckboxField, Field, SelectField, TextareaField } from "@/components/ui/field";
import {
  createAdminPathway,
  deleteAdminPathway,
  setAdminPathwayStages,
  setAdminPathwayStatus,
  updateAdminPathway,
} from "../api";
import {
  useAdminChange,
  useAdminPathway,
  useAdminPathways,
  useCategoryTree,
} from "../hooks";
import { adminKeys } from "../keys";
import { LEVELS } from "../labels";
import type { AdminPathwayDetail, AdminPathwayRow, CategoryNode } from "../types";
import { Options } from "./Options";
import { ResourcePicker } from "./ResourcePicker";
import { StatusBadge } from "./StatusBadge";

const flatCategories = (nodes: CategoryNode[]) =>
  nodes.flatMap((node) => [
    { id: node.id, name: node.name },
    ...node.children.map((child) => ({ id: child.id, name: `${node.name}: ${child.name}` })),
  ]);

function CategorySelect({
  label,
  value,
  categories,
  onChange,
}: {
  label: string;
  value: string;
  categories: { id: string; name: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <SelectField label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">All subjects</option>
      {categories.map((category) => (
        <option key={category.id} value={category.id}>
          {category.name}
        </option>
      ))}
    </SelectField>
  );
}

function NewPathwayForm({ onCreated }: { onCreated: (id: string) => void }) {
  const { data: tree = [] } = useCategoryTree();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty] = useState("all_levels");
  const [categoryId, setCategoryId] = useState("");
  const save = useAdminChange(
    (body: {
      title: string;
      description: string | null;
      difficulty: string;
      categoryId: string | null;
    }) => createAdminPathway(body),
    adminKeys.adminPathways(),
  );
  return (
    <form
      className="my-4 max-w-xl space-y-4 rounded-lg border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(
          {
            title,
            description: description || null,
            difficulty,
            categoryId: categoryId || null,
          },
          {
            onSuccess: (created) => {
              setTitle("");
              setDescription("");
              setDifficulty("all_levels");
              setCategoryId("");
              onCreated(created.id);
            },
          },
        );
      }}
    >
      <Field
        label="Title"
        required
        minLength={2}
        maxLength={200}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <TextareaField
        label="Description"
        rows={3}
        maxLength={1500}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Level"
          value={difficulty}
          onChange={(event) => setDifficulty(event.target.value)}
        >
          <Options from={LEVELS} />
        </SelectField>
        <CategorySelect
          label="Subject"
          value={categoryId}
          categories={flatCategories(tree)}
          onChange={setCategoryId}
        />
      </div>
      <FormError message={save.error?.message} />
      <Button type="submit" size="sm" disabled={save.isPending}>
        Save pathway as draft
      </Button>
    </form>
  );
}

function PathwayMetaForm({ pathway }: { pathway: AdminPathwayDetail }) {
  const { data: tree = [] } = useCategoryTree();
  const [title, setTitle] = useState(pathway.title);
  const [description, setDescription] = useState(pathway.description ?? "");
  const [difficulty, setDifficulty] = useState(pathway.difficulty);
  const [categoryId, setCategoryId] = useState(pathway.category?.id ?? "");
  const save = useAdminChange(
    (body: {
      title: string;
      description: string | null;
      difficulty: string;
      categoryId: string | null;
    }) => updateAdminPathway(pathway.id, body),
    adminKeys.adminPathways(),
  );
  return (
    <form
      className="space-y-4 rounded-lg border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({ title, description: description || null, difficulty, categoryId: categoryId || null });
      }}
    >
      <h3 className="text-2xl">Details</h3>
      <Field
        label="Title"
        required
        minLength={2}
        maxLength={200}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <TextareaField
        label="Description"
        rows={3}
        maxLength={1500}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Level"
          value={difficulty}
          onChange={(event) => setDifficulty(event.target.value)}
        >
          <Options from={LEVELS} />
        </SelectField>
        <CategorySelect
          label="Subject"
          value={categoryId}
          categories={flatCategories(tree)}
          onChange={setCategoryId}
        />
      </div>
      <FormError message={save.error?.message} />
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={save.isPending}>
          Save details
        </Button>
        {save.isSuccess && (
          <p role="status" className="text-sm font-semibold">
            Saved
          </p>
        )}
      </div>
    </form>
  );
}

function StatusControls({ pathway }: { pathway: AdminPathwayDetail }) {
  const change = useAdminChange(
    (status: string) => setAdminPathwayStatus(pathway.id, status),
    adminKeys.adminPathways(),
  );
  return (
    <section className="space-y-3 rounded-lg border bg-card p-5">
      <h3 className="text-2xl">Status</h3>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge value={pathway.workflowStatus} />
        {(["draft", "published", "archived"] as const)
          .filter((status) => status !== pathway.workflowStatus)
          .map((status) => (
            <Button
              key={status}
              variant="outline"
              size="sm"
              disabled={change.isPending}
              onClick={() => change.mutate(status)}
            >
              Move to {status === "published" ? "published" : status}
            </Button>
          ))}
      </div>
      <p className="text-sm text-muted-foreground">
        A pathway needs at least one published resource before it can be published.
      </p>
      <FormError message={change.error?.message} />
    </section>
  );
}

interface StageItemDraft {
  resourceId: string;
  title: string;
  isOptional: boolean;
}
interface StageDraft {
  title: string;
  description: string;
  items: StageItemDraft[];
}

function StageEditor({ pathway }: { pathway: AdminPathwayDetail }) {
  const [stages, setStages] = useState<StageDraft[]>(() =>
    pathway.stages.map((stage) => ({
      title: stage.title,
      description: stage.description ?? "",
      items: stage.items.map((item) => ({
        resourceId: item.resourceId,
        title: item.resource.title,
        isOptional: item.isOptional,
      })),
    })),
  );
  const save = useAdminChange(
    (body: StageDraft[]) =>
      setAdminPathwayStages(
        pathway.id,
        body.map((stage) => ({
          title: stage.title,
          description: stage.description || null,
          items: stage.items.map(({ resourceId, isOptional }) => ({ resourceId, isOptional })),
        })),
      ),
    adminKeys.adminPathways(),
  );
  const updateStage = (index: number, change: Partial<StageDraft>) =>
    setStages((now) => now.map((stage, at) => (at === index ? { ...stage, ...change } : stage)));

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-2xl">Stages and resources</h3>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setStages((now) => [...now, { title: "", description: "", items: [] }])
          }
        >
          Add a stage
        </Button>
      </div>
      {stages.length === 0 && (
        <p className="text-muted-foreground">No stages yet. Add one and pick its resources.</p>
      )}
      {stages.map((stage, index) => (
        <div key={index} className="space-y-4 rounded-lg border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-xl">Stage {index + 1}</h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setStages((now) => now.filter((_, at) => at !== index))}
            >
              Remove stage
            </Button>
          </div>
          <Field
            label="Stage title"
            required
            maxLength={200}
            value={stage.title}
            onChange={(event) => updateStage(index, { title: event.target.value })}
          />
          <TextareaField
            label="Stage description"
            rows={2}
            maxLength={1000}
            value={stage.description}
            onChange={(event) => updateStage(index, { description: event.target.value })}
          />
          {stage.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">No resources in this stage yet.</p>
          ) : (
            <ul className="divide-y border-y">
              {stage.items.map((item) => (
                <li key={item.resourceId} className="flex flex-wrap items-center gap-3 py-2">
                  <span className="min-w-0 flex-1 text-sm font-semibold break-words">
                    {item.title}
                  </span>
                  <CheckboxField
                    label="Optional"
                    checked={item.isOptional}
                    onChange={(event) =>
                      updateStage(index, {
                        items: stage.items.map((one) =>
                          one.resourceId === item.resourceId
                            ? { ...one, isOptional: event.target.checked }
                            : one,
                        ),
                      })
                    }
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      updateStage(index, {
                        items: stage.items.filter((one) => one.resourceId !== item.resourceId),
                      })
                    }
                  >
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <ResourcePicker
            excludeIds={stage.items.map(({ resourceId }) => resourceId)}
            pickLabel="Add to stage"
            onPick={(resource) =>
              updateStage(index, {
                items: [
                  ...stage.items,
                  { resourceId: resource.id, title: resource.title, isOptional: false },
                ],
              })
            }
          />
        </div>
      ))}
      <FormError message={save.error?.message} />
      {save.isSuccess && (
        <p role="status" className="text-sm font-semibold">
          Stages saved
        </p>
      )}
      <Button disabled={save.isPending} onClick={() => save.mutate(stages)}>
        Save stages
      </Button>
    </section>
  );
}

function AdminPathwayPanel({ id, onDeleted }: { id: string; onDeleted: () => void }) {
  const { data: pathway, isPending, isError, refetch } = useAdminPathway(id);
  const remove = useAdminChange(
    () => deleteAdminPathway(id),
    adminKeys.adminPathways(),
  );
  if (isPending) return <p role="status">Loading the pathway</p>;
  if (isError || !pathway) {
    return (
      <StateMessage
        isError
        title="The pathway did not load"
        action={<Button onClick={() => void refetch()}>Load it again</Button>}
      />
    );
  }
  return (
    <div className="my-4 space-y-6 rounded-lg border-2 border-art-clay/40 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Public address: /pathways/{pathway.slug}
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={remove.isPending}
          onClick={() => {
            if (window.confirm(`Delete "${pathway.title}" and its stages?`))
              remove.mutate(undefined, { onSuccess: onDeleted });
          }}
        >
          Delete pathway
        </Button>
      </div>
      <FormError message={remove.error?.message} />
      <PathwayMetaForm pathway={pathway} />
      <StatusControls pathway={pathway} />
      <StageEditor pathway={pathway} />
    </div>
  );
}

export function AdminPathwaysPage() {
  const { data: pathways = [], isPending, isError, refetch } = useAdminPathways();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string>();

  if (isPending) return <p role="status">Loading the pathways</p>;
  if (isError) {
    return (
      <StateMessage
        isError
        title="The pathways did not load"
        action={<Button onClick={() => void refetch()}>Load them again</Button>}
      />
    );
  }
  return (
    <>
      <PageHeader
        title="Pathways"
        intro="Step-by-step routes through resources. Build the stages, then publish when it is ready."
      >
        <Button onClick={() => setCreating((open) => !open)}>Add a pathway</Button>
      </PageHeader>
      {creating && (
        <NewPathwayForm
          onCreated={(id) => {
            setCreating(false);
            setEditing(id);
          }}
        />
      )}
      {pathways.length === 0 ? (
        <StateMessage title="No pathways yet" />
      ) : (
        <ul className="mt-8 border-t">
          {pathways.map((pathway: AdminPathwayRow) => (
            <li key={pathway.id} className="border-b">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
                <div className="min-w-48 flex-1">
                  <p className="font-semibold">{pathway.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {pathway.category?.name ?? "All subjects"} ·{" "}
                    {pathway._count.pathwayStages === 1
                      ? "1 stage"
                      : `${pathway._count.pathwayStages} stages`}{" "}
                    · {pathway._count.pathwayEnrollments} enrolled
                  </p>
                </div>
                <StatusBadge value={pathway.workflowStatus} />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditing(editing === pathway.id ? undefined : pathway.id)}
                >
                  {editing === pathway.id ? "Close" : "Edit"}
                </Button>
              </div>
              {editing === pathway.id && (
                <AdminPathwayPanel id={pathway.id} onDeleted={() => setEditing(undefined)} />
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
