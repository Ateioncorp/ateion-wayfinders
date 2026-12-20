import { z } from "zod";
import { ReportStatus, ReportType } from "@/generated/prisma/enums.js";
import { paginationQuery } from "@/utils/pagination.js";

const message = (min: number, hint: string) => z.string().trim().min(min, hint).max(4000);
const slug = z
  .string()
  .max(220)
  .regex(/^[a-z0-9-]+$/);

export const createReportBody = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("broken_link"),
    slug,
    message: z.string().trim().max(1000).optional(),
  }),
  z.object({ type: z.literal("topic_request"), message: message(3, "Tell us the topic").max(300) }),
  z.object({
    type: z.literal("takedown"),
    /** The page on Wayfinders, as a link or its last part. */
    page: z.string().trim().min(1, "Paste the link of the page").max(600),
    name: z.string().trim().min(2, "Enter your name").max(120),
    email: z.string().trim().pipe(z.email("Enter an email like name@example.com").max(254)),
    message: message(20, "Describe the work and why it should come down"),
    isOwner: z.literal(true, "Confirm this to send the request"),
  }),
]);
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());
export const listReportsQuery = z.object({
  ...paginationQuery,
  type: optional(z.enum(ReportType)),
  status: optional(z.enum(ReportStatus)),
});
export const reportIdParams = z.object({ id: z.uuid() });
export const updateReportBody = z.object({ status: z.enum(ReportStatus) });

export type CreateReportBody = z.infer<typeof createReportBody>;
export type ListReportsQuery = z.infer<typeof listReportsQuery>;
export type ReportIdParams = z.infer<typeof reportIdParams>;
export type UpdateReportBody = z.infer<typeof updateReportBody>;
