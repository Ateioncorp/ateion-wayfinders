import { z } from "zod";

const email = z.string().trim().max(254).pipe(z.email("Enter a valid email address"));
const password = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(128, "Use at most 128 characters");
const linkToken = z.string().min(20).max(200);
const totpCode = z.string().regex(/^\d{6}$/, "Enter the 6-digit code from your app");
y;
export const registerBody = z.object({
  email,
  password,
  displayName: z.string().trim().min(1).max(120),
  adultDeclared: z.literal(true, "You must be 18 or older to create an account"),
  acceptTerms: z.literal(true, "Please accept the terms to continue"),
});

export const loginBody = z.object({ email, password: z.string().min(1).max(128) });
/** Shown as XXXXX-XXXXX; spaces, dashes and lower case are accepted. */
const recoveryCode = z
  .string()
  .transform((value) => value.replace(/[\s-]/g, "").toUpperCase())
  .pipe(z.string().regex(/^[A-Z2-9]{10}$/, "Enter a recovery code like ABCDE-23456"));

export const mfaLoginBody = z
  .object({
    challengeToken: z.string().min(1).max(1000),
    code: totpCode.optional(),
    recoveryCode: recoveryCode.optional(),
  })
  .refine((body) => (body.code === undefined) !== (body.recoveryCode === undefined), {
    path: ["code"],
    message: "Enter a code from your app or one recovery code",
  });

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
export type MfaCodeBody = z.infer<typeof mfaCodeBody>;
