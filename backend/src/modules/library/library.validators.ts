import { z } from "zod";
import { paginationQuery } from "@/utils/pagination.js";

const title = z.string().trim().min(1, "Enter a name").max(200);
const description = z
  .string()
  .trim()
  .max(500)
  .transform((text) => text || null)
  .nullable();

export const libraryListQuery = z.object({ ...paginationQuery });
export const libraryResourceParams = z.object({ resourceId: z.uuid() });
export const collectionParams = z.object({ id: z.uuid() });
export const collectionItemParams = z.object({ id: z.uuid(), resourceId: z.uuid() });
export const createCollectionBody = z.object({ title, description: description.optional() });
export const updateCollectionBody = createCollectionBody.partial();
export const addItemBody = z.object({ resourceId: z.uuid() });

export type LibraryListQuery = z.infer<typeof libraryListQuery>;
export type LibraryResourceParams = z.infer<typeof libraryResourceParams>;
export type CollectionParams = z.infer<typeof collectionParams>;
export type CollectionItemParams = z.infer<typeof collectionItemParams>;
export type CreateCollectionBody = z.infer<typeof createCollectionBody>;
export type UpdateCollectionBody = z.infer<typeof updateCollectionBody>;
export type AddItemBody = z.infer<typeof addItemBody>;

// ---- Progress, notes, history and goals (Phase 2)
export const resourceProgressBody = z
  .object({
    status: z.enum(["not_started", "in_progress", "completed"]).optional(),
    note: z
      .string()
      .trim()
      .max(2000)
      .transform((text) => text || null)
      .nullable()
      .optional(),
  })
  .refine((value) => value.status !== undefined || value.note !== undefined, {
    message: "Choose a status or write a note",
  });

export const goalIdParams = z.object({ id: z.uuid() });
export const goalListQuery = z.object({
  status: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.enum(["active", "achieved", "archived"]).optional(),
  ),
});
export const createGoalBody = z.object({
  title: z.string().trim().min(2, "Name your goal").max(200),
  description: z
    .string()
    .trim()
    .max(1000)
    .transform((text) => text || null)
    .nullable()
    .optional(),
  targetDate: z.coerce.date().nullable().optional(),
});
export const updateGoalBody = z
  .object({
    title: z.string().trim().min(2).max(200).optional(),
    description: z
      .string()
      .trim()
      .max(1000)
      .transform((text) => text || null)
      .nullable()
      .optional(),
    targetDate: z.coerce.date().nullable().optional(),
    status: z.enum(["active", "achieved", "archived"]).optional(),
  })
  .refine((value) => Object.values(value).some((one) => one !== undefined), {
    message: "Choose something to change",
  });

export type ResourceProgressBody = z.infer<typeof resourceProgressBody>;
export type GoalIdParams = z.infer<typeof goalIdParams>;
export type GoalListQuery = z.infer<typeof goalListQuery>;
export type CreateGoalBody = z.infer<typeof createGoalBody>;
export type UpdateGoalBody = z.infer<typeof updateGoalBody>;
