import { z } from "zod";
import {
  PASSWORD_MAX,
  PASSWORD_MESSAGES,
  PASSWORD_MIN,
  isCommonPassword,
  isPersonalPassword,
} from "@/lib/passwordRules";

const email = z.string().trim().max(254).pipe(z.email("Enter an email like name@example.com"));
const newPassword = z
  .string()
  .min(PASSWORD_MIN, { error: PASSWORD_MESSAGES.short, abort: true })
  .max(PASSWORD_MAX, { error: PASSWORD_MESSAGES.long, abort: true })
  .refine((value) => !isCommonPassword(value), PASSWORD_MESSAGES.common);

export const consentSchema = z.object({
  adultDeclared: z.boolean().refine(Boolean, "You must be 18 or older to create an account"),
  acceptTerms: z.boolean().refine(Boolean, "Accept the terms to continue"),
});

export const registerSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .max(120, "Use at most 120 characters")
      .regex(/\p{L}/u, "Enter your name")
      .regex(/^[^<>@/\\]*$/, "Use only letters, spaces and simple punctuation"),
    email,
    password: newPassword,
    ...consentSchema.shape,
  })
  .refine((form) => !isPersonalPassword(form.password, [form.email, form.displayName]), {
    path: ["password"],
    message: PASSWORD_MESSAGES.personal,
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(128),
});

export const emailSchema = z.object({ email });
export const newPasswordSchema = z.object({ password: newPassword });

export const appCodeSchema = z.object({
  code: z
    .string()
    .transform((value) => value.replace(/\s/g, ""))
    .pipe(z.string().regex(/^\d{6}$/, "Enter the 6-digit code from your app")),
});

export const recoveryCodeSchema = z.object({
  code: z
    .string()
    .transform((value) => value.replace(/[\s-]/g, "").toUpperCase())
    .pipe(z.string().regex(/^[A-Z2-9]{10}$/, "Enter a recovery code like ABCDE-23456")),
});

export type ConsentValues = z.infer<typeof consentSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type LoginValues = z.infer<typeof loginSchema>;
export type EmailValues = z.infer<typeof emailSchema>;
export type NewPasswordValues = z.infer<typeof newPasswordSchema>;
export type CodeValues = z.infer<typeof appCodeSchema>;
