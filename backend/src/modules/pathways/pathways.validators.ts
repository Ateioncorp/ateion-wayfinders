import { z } from "zod";
import { DifficultyLevel } from "@/generated/prisma/enums.js";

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
  .regex(/^[a-z0-9-]+$/);

export const pathwaySlugParams = z.object({ slug });
export const pathwayIdParams = z.object({ id: z.uuid() });
export const createPathwayBody = z.object({
  title: z.string().trim().min(2, "Enter a title").max(200),
  description: optionalText(1500).optional(),
  categoryId: z.uuid().nullable().optional(),
  difficulty: z.enum(DifficultyLevel).default("all_levels"),
});
export const updatePathwayBody = z.object({
  title: z.string().trim().min(2, "Enter a title").max(200).optional(),
  description: optionalText(1500).optional(),
  categoryId: z.uuid().nullable().optional(),
  difficulty: z.enum(DifficultyLevel).optional(),
});
export const pathwayStatusBody = z.object({
  workflowStatus: z.enum(["draft", "published", "archived"]),
});
export const pathwayItemBody = z.object({
  resourceId: z.uuid(),
  isOptional: z.boolean().default(false),
});
export const pathwayStagesBody = z.object({
  stages: z
    .array(
      z.object({
        title: z.string().trim().min(1, "Name this stage").max(200),
        description: optionalText(1000).optional(),
        items: z.array(pathwayItemBody).max(50),
      }),
    )
    .max(20),
});

export type PathwaySlugParams = z.infer<typeof pathwaySlugParams>;
export type PathwayIdParams = z.infer<typeof pathwayIdParams>;
export type CreatePathwayBody = z.infer<typeof createPathwayBody>;
export type UpdatePathwayBody = z.infer<typeof updatePathwayBody>;
export type PathwayStatusBody = z.infer<typeof pathwayStatusBody>;
export type PathwayStagesBody = z.infer<typeof pathwayStagesBody>;
