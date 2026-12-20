import { z } from "zod";
import type { AdminResource, ResourceBody } from "./types";

/** Lists are typed as text: names with commas, prerequisites one per line. */
export const resourceFormSchema = z.object({
  title: z.string().trim().min(3, "Enter a title").max(300),
  externalUrl: z
    .string()
    .trim()
    .pipe(z.url({ protocol: /^https?$/, error: "Enter a full link that starts with https://" })),
  summary: z.string().trim().max(1500, "Use at most 1500 characters"),
  format: z.string().min(1),
  difficulty: z.string().min(1),
  language: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z]{2,3}$/, "Use a short code such as en or hi"),
  sourceName: z.string().trim().max(160),
  accessType: z.string().min(1),
  tier: z.string().min(1),
  licenceId: z.string(),
  primaryCategoryId: z.string().min(1, "Choose a main category"),
  otherCategoryIds: z.array(z.string()).max(6, "Choose at most 6"),
  creators: z.string(),
  tags: z.string(),
  prerequisites: z.string(),
  durationMinutes: z
    .string()
    .trim()
    .regex(/^([1-9]\d{0,4})?$/, "Enter whole minutes, or leave it empty"),
});
export type ResourceFormValues = z.infer<typeof resourceFormSchema>;

const split = (text: string, by: string) =>
  text
    .split(by)
    .map((part) => part.trim())
    .filter(Boolean);

export const toBody = (values: ResourceFormValues): ResourceBody => ({
  ...values,
  summary: values.summary || null,
  sourceName: values.sourceName || null,
  licenceId: values.licenceId || null,
  otherCategoryIds: values.otherCategoryIds.filter((id) => id !== values.primaryCategoryId),
  creators: split(values.creators, ","),
  tags: split(values.tags, ","),
  prerequisites: split(values.prerequisites, "\n"),
  durationMinutes: values.durationMinutes ? Number(values.durationMinutes) : null,
});

export const toFormValues = (resource?: AdminResource): ResourceFormValues => ({
  title: resource?.title ?? "",
  externalUrl: resource?.externalUrl ?? "",
  summary: resource?.summary ?? "",
  format: resource?.format ?? "course",
  difficulty: resource?.difficulty ?? "all_levels",
  language: resource?.language ?? "en",
  sourceName: resource?.sourceName ?? "",
  accessType: resource?.accessType ?? "open",
  tier: resource?.tier ?? "free",
  licenceId: resource?.licenceId ?? "",
  primaryCategoryId: resource?.primaryCategoryId ?? "",
  otherCategoryIds: resource?.otherCategoryIds ?? [],
  creators: resource?.creators.join(", ") ?? "",
  tags: resource?.tags.join(", ") ?? "",
  prerequisites: resource?.prerequisites.join("\n") ?? "",
  durationMinutes: resource?.durationMinutes?.toString() ?? "",
});
