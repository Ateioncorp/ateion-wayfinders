import { z } from "zod";
import { BillingInterval } from "@/generated/prisma/enums.js";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((text) => text || null)
    .nullable();

export const planIdParams = z.object({ id: z.uuid() });

const planFields = {
  name: z.string().trim().min(2, "Enter a plan name").max(120),
  description: optionalText(1000),
  pricePaise: z.number().int().min(0).max(100_000_000),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Use a three-letter currency code"),
  billingInterval: z.enum(BillingInterval).nullable(),
  features: z.record(z.string(), z.json()).nullable(),
  isPublic: z.boolean(),
  isActive: z.boolean(),
};

export const createPlanBody = z.object({
  code: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,40}$/, "Use lowercase letters, numbers and dashes"),
  ...planFields,
  description: planFields.description.optional(),
  currency: planFields.currency.default("INR"),
  billingInterval: planFields.billingInterval.default(null),
  features: planFields.features.optional(),
  isPublic: planFields.isPublic.default(true),
  isActive: planFields.isActive.default(true),
});

export const updatePlanBody = z
  .object({
    name: planFields.name.optional(),
    description: planFields.description.optional(),
    pricePaise: planFields.pricePaise.optional(),
    currency: planFields.currency.optional(),
    billingInterval: planFields.billingInterval.optional(),
    features: planFields.features.optional(),
    isPublic: planFields.isPublic.optional(),
    isActive: planFields.isActive.optional(),
  })
  .refine((value) => Object.values(value).some((one) => one !== undefined), {
    message: "Choose something to change",
  });

export type PlanIdParams = z.infer<typeof planIdParams>;
export type CreatePlanBody = z.infer<typeof createPlanBody>;
export type UpdatePlanBody = z.infer<typeof updatePlanBody>;
