import { z } from "zod";
import { displayName } from "@/modules/auth/auth.validators.js";

export const updateAccountBody = z.object({ displayName });
export const deleteAccountBody = z.object({
  /** For accounts that have a password. */
  password: z.string().max(128).optional(),
  /** Typed in full by people who only use Google. */
  email: z.string().trim().max(254).optional(),
});

export type UpdateAccountBody = z.infer<typeof updateAccountBody>;
export type DeleteAccountBody = z.infer<typeof deleteAccountBody>;
