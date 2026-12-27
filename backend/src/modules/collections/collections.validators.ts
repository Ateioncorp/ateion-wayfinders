import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((text) => text || null)
    .nullable();
const slug = z
  .string()
  .trim()
  .toLowerCase()
  .max(220)
  .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes");

export const collectionSlugParams = z.object({ slug });
export const curatedCollectionIdParams = z.object({ id: z.uuid() });
export const createCuratedCollectionBody = z.object({
  title: z.string().trim().min(2, "Enter a title").max(200),
  slug: slug.optional(),
  description: optionalText(1000).optional(),
  isFeatured: z.boolean().default(false),
  featuredRank: z.number().int().min(1).max(999).nullable().default(null),
});
export const updateCuratedCollectionBody = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: optionalText(1000).optional(),
  isFeatured: z.boolean().optional(),
  featuredRank: z.number().int().min(1).max(999).nullable().optional(),
});
export const setCollectionItemsBody = z.object({
  resourceIds: z.array(z.uuid()).max(100),
});

export type CollectionSlugParams = z.infer<typeof collectionSlugParams>;
export type CuratedCollectionIdParams = z.infer<typeof curatedCollectionIdParams>;
export type CreateCuratedCollectionBody = z.infer<typeof createCuratedCollectionBody>;
export type UpdateCuratedCollectionBody = z.infer<typeof updateCuratedCollectionBody>;
export type SetCollectionItemsBody = z.infer<typeof setCollectionItemsBody>;
