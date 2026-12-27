import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((text) => text || null)
    .nullable();

export const qualityLabelIdParams = z.object({ id: z.uuid() });
export const createQualityLabelBody = z.object({
  name: z.string().trim().min(2, "Enter a label name").max(120),
  description: optionalText(500).optional(),
});
export const updateQualityLabelBody = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: optionalText(500).optional(),
  isActive: z.boolean().optional(),
});

export type QualityLabelIdParams = z.infer<typeof qualityLabelIdParams>;
export type CreateQualityLabelBody = z.infer<typeof createQualityLabelBody>;
export type UpdateQualityLabelBody = z.infer<typeof updateQualityLabelBody>;
