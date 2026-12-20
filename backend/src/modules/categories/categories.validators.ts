import { z } from "zod";

const name = z.string().trim().min(2, "Enter a name").max(120);
const description = z
  .string()
  .trim()
  .max(500)
  .transform((text) => text || null)
  .nullable();
const sortOrder = z.number().int().min(0).max(10_000);

export const categoryIdParams = z.object({ id: z.uuid() });
export const createCategoryBody = z.object({
  name,
  description: description.optional(),
  parentId: z.uuid().nullable().optional(),
  sortOrder: sortOrder.optional(),
  isLive: z.boolean().optional(),
});
export const updateCategoryBody = createCategoryBody.partial();

export type CategoryIdParams = z.infer<typeof categoryIdParams>;
export type CreateCategoryBody = z.infer<typeof createCategoryBody>;
export type UpdateCategoryBody = z.infer<typeof updateCategoryBody>;
