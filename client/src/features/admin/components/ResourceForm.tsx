"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/shared/FormError";
import { Button } from "@/components/ui/button";
import { CheckboxField, Field, SelectField, TextareaField } from "@/components/ui/field";
import { showServerErrors } from "@/lib/formErrors";
import { createResource, updateResource } from "../api";
import { useCategoryTree, useLicences, useResourceStep } from "../hooks";
import { ACCESS, FORMATS, LEVELS, TIERS } from "../labels";
import { resourceFormSchema, toBody, toFormValues, type ResourceFormValues } from "../resourceForm";
import type { AdminResource } from "../types";
import { Options } from "./Options";

const FIELDS = Object.keys(resourceFormSchema.shape) as (keyof ResourceFormValues)[];

interface ResourceFormProps {
  resource?: AdminResource;
  onSaved?: (resource: AdminResource) => void;
}

export function ResourceForm({ resource, onSaved }: ResourceFormProps) {
  const { data: categories = [], isPending } = useCategoryTree();
  const { data: licences = [], isPending: areLicencesPending } = useLicences();
  const form = useForm<ResourceFormValues>({
    resolver: zodResolver(resourceFormSchema),
    mode: "onTouched",
    defaultValues: toFormValues(resource),
  });
  const { errors } = form.formState;
  const save = useResourceStep((values: ResourceFormValues) =>
    resource ? updateResource(resource.id, toBody(values)) : createResource(toBody(values)),
  );
  const submit = form.handleSubmit((values) =>
    save.mutate(values, {
      onSuccess: (saved) => {
        form.reset(toFormValues(saved));
        onSaved?.(saved);
      },
      onError: (error) => showServerErrors(error, FIELDS, form.setError),
    }),
  );
  // The menus need their options before the form can show the saved choice.
  if (isPending || areLicencesPending) return <p role="status">Loading the form</p>;

  const options = categories.flatMap(({ id, name, children }) => [
    { id, name },
    ...children.map((child) => ({ id: child.id, name: `${name}: ${child.name}` })),
  ]);
  const text = (name: keyof ResourceFormValues, label: string, hint?: string) => (
    <Field label={label} hint={hint} error={errors[name]?.message} {...form.register(name)} />
  );

  return (
    <form noValidate className="space-y-6" onSubmit={submit}>
      {text("title", "Title", "Write your own. Do not copy a title from YouTube.")}
      {text("externalUrl", "Link to the original")}
      <TextareaField
        label="Summary"
        hint="In your own words: what it teaches and who it is for. Needed before it can go live."
        error={errors.summary?.message}
        {...form.register("summary")}
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <SelectField label="Format" {...form.register("format")}>
          <Options from={FORMATS} />
        </SelectField>
        <SelectField label="Level" {...form.register("difficulty")}>
          <Options from={LEVELS} />
        </SelectField>
        {text("creators", "Creators", "Separate names with commas.")}
        {text("sourceName", "Source", "For example MIT OpenCourseWare.")}
        {text("durationMinutes", "Time in minutes")}
        {text("language", "Language code", "en, hi, mr…")}
        <SelectField label="Cost at the source" {...form.register("accessType")}>
          <Options from={ACCESS} />
        </SelectField>
        <SelectField label="On Wayfinders" {...form.register("tier")}>
          <Options from={TIERS} />
        </SelectField>
        <SelectField
          label="Licence"
          hint="Premium needs one that allows commercial use."
          {...form.register("licenceId")}
        >
          <option value="">Not known</option>
          {licences.map(({ id, name, allowsCommercial }) => (
            <option key={id} value={id}>
              {name}
              {allowsCommercial ? "" : " (no commercial use)"}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Main category"
          error={errors.primaryCategoryId?.message}
          {...form.register("primaryCategoryId")}
        >
          <option value="">Choose one</option>
          {options.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </SelectField>
      </div>
      <details>
        <summary className="cursor-pointer py-1 font-semibold">Other categories</summary>
        <fieldset className="mt-3 grid gap-3 sm:grid-cols-2">
          <legend className="sr-only">Other categories</legend>
          {options.map(({ id, name }) => (
            <CheckboxField
              key={id}
              label={name}
              value={id}
              {...form.register("otherCategoryIds")}
            />
          ))}
        </fieldset>
        {errors.otherCategoryIds && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {errors.otherCategoryIds.message}
          </p>
        )}
      </details>
      {text("tags", "Tags", "Separate them with commas. They help search.")}
      <TextareaField
        label="What to know first"
        hint="One per line. Leave empty if anyone can start."
        rows={3}
        error={errors.prerequisites?.message}
        {...form.register("prerequisites")}
      />
      <FormError message={errors.root?.message} />
      <div className="flex items-center gap-4">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Saving…" : resource ? "Save changes" : "Save as a draft"}
        </Button>
        {save.isSuccess && !form.formState.isDirty && <p role="status">Saved</p>}
      </div>
    </form>
  );
}
