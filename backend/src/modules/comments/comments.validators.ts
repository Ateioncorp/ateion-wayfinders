import { z } from "zod";
import { paginationQuery } from "@/utils/pagination.js";

const slug = z
  .string()
  .max(220)
  .regex(/^[a-z0-9-]+$/);

export const slugParams = z.object({ slug });
export const commentIdParams = z.object({ id: z.uuid() });

export const listCommentsQuery = z.object({
  ...paginationQuery,
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export const createCommentBody = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Write something first")
    .max(1000, "Keep it under 1000 characters"),
  /** Set when replying. */
  parentId: z.uuid().optional(),
});

export const reportCommentBody = z.object({
  reason: z
    .string()
    .trim()
    .max(300)
    .transform((text) => text || undefined)
    .optional(),
});

export type SlugParams = z.infer<typeof slugParams>;
export type CommentIdParams = z.infer<typeof commentIdParams>;
export type ListCommentsQuery = z.infer<typeof listCommentsQuery>;
export type CreateCommentBody = z.infer<typeof createCommentBody>;
export type ReportCommentBody = z.infer<typeof reportCommentBody>;
