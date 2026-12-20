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
