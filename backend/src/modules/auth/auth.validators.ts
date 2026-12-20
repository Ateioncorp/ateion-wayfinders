import { z } from "zod";
import {
  PASSWORD_MAX,
  PASSWORD_MESSAGES,
  PASSWORD_MIN,
  isCommonPassword,
  isPersonalPassword,
} from "@/utils/passwordRules.js";

const email = z.string().trim().max(254).pipe(z.email("Enter a valid email address"));
const password = z
  .string()
  .min(PASSWORD_MIN, { error: PASSWORD_MESSAGES.short, abort: true })
  .max(PASSWORD_MAX, { error: PASSWORD_MESSAGES.long, abort: true })
  .refine((value) => !isCommonPassword(value), PASSWORD_MESSAGES.common);
export const displayName = z
  .string()
  .trim()
  .max(120)
  .regex(/\p{L}/u, "Enter your name")
  .regex(/^[^<>@/\\]*$/, "Use only letters, spaces and simple punctuation");
const linkToken = z.string().min(20).max(200);
const totpCode = z.string().regex(/^\d{6}$/, "Enter the 6-digit code from your app");

export const registerBody = z
  .object({
    email,
    password,
    displayName,
    adultDeclared: z.literal(true, "You must be 18 or older to create an account"),
    acceptTerms: z.literal(true, "Please accept the terms to continue"),
  })
  .refine((body) => !isPersonalPassword(body.password, [body.email, body.displayName]), {
    path: ["password"],
    message: PASSWORD_MESSAGES.personal,
  });

export const loginBody = z.object({ email, password: z.string().min(1).max(128) });
/** Shown as XXXXX-XXXXX; spaces, dashes and lower case are accepted. */
const recoveryCode = z
  .string()
  .transform((value) => value.replace(/[\s-]/g, "").toUpperCase())
  .pipe(z.string().regex(/^[A-Z2-9]{10}$/, "Enter a recovery code like ABCDE-23456"));

const oneCode = { code: totpCode.optional(), recoveryCode: recoveryCode.optional() };
const hasOneCode = (body: { code?: string; recoveryCode?: string }) =>
  (body.code === undefined) !== (body.recoveryCode === undefined);
const oneCodeError = {
  path: ["code"],
  message: "Enter a code from your app or one recovery code",
};

export const mfaLoginBody = z
  .object({ challengeToken: z.string().min(1).max(1000), ...oneCode })
  .refine(hasOneCode, oneCodeError);
export const mfaDisableBody = z.object(oneCode).refine(hasOneCode, oneCodeError);

export const googleLoginBody = z.object({
  idToken: z.string().min(1).max(4096),
  /** Needed only when this Google account creates a new Wayfinders account. */
  adultDeclared: z.boolean().optional(),
  acceptTerms: z.boolean().optional(),
});
export const emailBody = z.object({ email });
export const tokenBody = z.object({ token: linkToken });
export const resetPasswordBody = z.object({ token: linkToken, password });
export const mfaCodeBody = z.object({ code: totpCode });

export type RegisterBody = z.infer<typeof registerBody>;
export type LoginBody = z.infer<typeof loginBody>;
export type MfaLoginBody = z.infer<typeof mfaLoginBody>;
export type EmailBody = z.infer<typeof emailBody>;
export type TokenBody = z.infer<typeof tokenBody>;
export type ResetPasswordBody = z.infer<typeof resetPasswordBody>;
export type GoogleLoginBody = z.infer<typeof googleLoginBody>;
export type MfaDisableBody = z.infer<typeof mfaDisableBody>;
export type MfaCodeBody = z.infer<typeof mfaCodeBody>;
