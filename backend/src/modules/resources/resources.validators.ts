import { z } from "zod";
import {
  AccessType,
  ContentTier,
  DifficultyLevel,
  ResourceFormat,
  RightsStatus,
  WorkflowStatus,
} from "@/generated/prisma/enums.js";
import { paginationQuery } from "@/utils/pagination.js";
import { webUrl } from "@/utils/resourceUrl.js";

export const DURATIONS = ["short", "medium", "long"] as const;

/** An empty value in the address bar ("?format=") means no filter. */
const filter = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const slug = z
  .string()
  .max(220)
  .regex(/^[a-z0-9-]+$/);

export const listResourcesQuery = z.object({
  ...paginationQuery,
  pageSize: z.coerce.number().int().min(1).max(48).default(24),
  q: filter(z.string().trim().max(120)),
  category: filter(slug),
  format: filter(z.enum(ResourceFormat)),
  difficulty: filter(z.enum(DifficultyLevel)),
  access: filter(z.enum(AccessType)),
  tier: filter(z.enum(ContentTier)),
  duration: filter(z.enum(DURATIONS)),
  language: filter(z.string().max(8)),
  source: filter(z.string().max(160)),
  sort: filter(z.enum(["relevance", "newest", "title"])),
});
export const resourceSlugParams = z.object({ slug });
export const resourceIdParams = z.object({ id: z.uuid() });

// ---- Admin
export const adminListQuery = z.object({
  ...paginationQuery,
  search: filter(z.string().trim().max(120)),
  status: filter(z.enum(WorkflowStatus)),
  rights: filter(z.enum(RightsStatus)),
});

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((text) => text || null)
    .nullable();
const names = (max: number) => z.array(z.string().trim().min(1).max(max)).max(12);

const resourceFields = z.object({
  title: z.string().trim().min(3, "Enter a title").max(300),
  summary: optionalText(1500),
  format: z.enum(ResourceFormat),
  difficulty: z.enum(DifficultyLevel),
  language: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z]{2,3}$/, "Use a short code such as en or hi"),
  sourceName: optionalText(160),
  externalUrl: webUrl,
  accessType: z.enum(AccessType),
  tier: z.enum(ContentTier),
  licenceId: z.uuid().nullable(),
  primaryCategoryId: z.uuid("Choose a main category"),
  otherCategoryIds: z.array(z.uuid()).max(6),
  creators: names(200),
  tags: names(80),
  prerequisites: names(160),
  durationMinutes: z.number().int().min(1).max(100_000).nullable(),
});

export const createResourceBody = resourceFields.extend({
  summary: resourceFields.shape.summary.default(null),
  difficulty: resourceFields.shape.difficulty.default("all_levels"),
  language: resourceFields.shape.language.default("en"),
  sourceName: resourceFields.shape.sourceName.default(null),
  accessType: resourceFields.shape.accessType.default("open"),
  tier: resourceFields.shape.tier.default("free"),
  licenceId: resourceFields.shape.licenceId.default(null),
  otherCategoryIds: resourceFields.shape.otherCategoryIds.default([]),
  creators: resourceFields.shape.creators.default([]),
  tags: resourceFields.shape.tags.default([]),
  prerequisites: resourceFields.shape.prerequisites.default([]),
  durationMinutes: resourceFields.shape.durationMinutes.default(null),
});
export const updateResourceBody = resourceFields.partial();
export const rightsBody = z.object({
  rightsStatus: z.enum(RightsStatus),
  rightsNotes: optionalText(1000).optional(),
});
export const importBody = z.object({ csv: z.string().min(1, "Choose a CSV file").max(900_000) });

export type ListResourcesQuery = z.infer<typeof listResourcesQuery>;
export type ResourceSlugParams = z.infer<typeof resourceSlugParams>;
export type ResourceIdParams = z.infer<typeof resourceIdParams>;
export type AdminListQuery = z.infer<typeof adminListQuery>;
export type CreateResourceBody = z.infer<typeof createResourceBody>;
export type UpdateResourceBody = z.infer<typeof updateResourceBody>;
export type RightsBody = z.infer<typeof rightsBody>;
export type ImportBody = z.infer<typeof importBody>;

export const workflowTransitionBody = z.object({
  toStatus: z.enum(WorkflowStatus),
  note: optionalText(1000).optional(),
});

export const setQualityLabelsBody = z.object({
  labelIds: z.array(z.uuid()).max(20),
});

export const bulkEditBody = z
  .object({
    ids: z.array(z.uuid()).min(1, "Choose at least one resource").max(100),
    changes: z
      .object({
        difficulty: z.enum(DifficultyLevel).optional(),
        language: z
          .string()
          .trim()
          .toLowerCase()
          .regex(/^[a-z]{2,3}$/, "Use a short code such as en or hi")
          .optional(),
        format: z.enum(ResourceFormat).optional(),
        tags: names(80).optional(),
        qualityLabelIds: z.array(z.uuid()).max(20).optional(),
      })
      .refine((value) => Object.values(value).some((one) => one !== undefined), {
        message: "Choose at least one change",
      }),
  })
  .strict();

export const resourceLinkBody = z
  .object({
    toResourceId: z.uuid(),
    relation: z.enum(["related", "interdisciplinary"]).default("related"),
    whyText: optionalText(300).optional(),
  })
  .refine((value) => value.relation !== "interdisciplinary" || (value.whyText?.length ?? 0) >= 3, {
    message: "Say why this link crosses subjects",
    path: ["whyText"],
  });

export const resourceLinkParams = z.object({ id: z.uuid(), linkId: z.uuid() });

export type WorkflowTransitionBody = z.infer<typeof workflowTransitionBody>;
export type SetQualityLabelsBody = z.infer<typeof setQualityLabelsBody>;
export type BulkEditBody = z.infer<typeof bulkEditBody>;
export type ResourceLinkBody = z.infer<typeof resourceLinkBody>;
export type ResourceLinkParams = z.infer<typeof resourceLinkParams>;