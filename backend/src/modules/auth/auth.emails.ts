import { env } from "@/config/env.js";
import type { Mail } from "@/lib/mailer.js";

const link = (path: string, token: string) =>
  `${env.CLIENT_URL}${path}?${new URLSearchParams({ token })}`;

export const verifyEmailMail = (to: string, token: string): Mail => ({
  to,
  subject: "Confirm your email for ATEION Wayfinders",
  text: `Welcome to ATEION Wayfinders.\n\nConfirm your email with this link (valid for 24 hours):\n${link("/verify-email", token)}\n\nIf you did not sign up, you can ignore this email.`,
});

export const alreadyRegisteredMail = (to: string): Mail => ({
  to,
  subject: "You already have an ATEION Wayfinders account",
  text: `Someone tried to sign up with this email, but it already has an account.\n\nSign in: ${env.CLIENT_URL}/login\nForgot your password? ${env.CLIENT_URL}/forgot-password\n\nIf this was not you, you can ignore this email.`,
});

export const resetPasswordMail = (to: string, token: string): Mail => ({
  to,
  subject: "Reset your ATEION Wayfinders password",
  text: `Choose a new password with this link (valid for 1 hour):\n${link("/reset-password", token)}\n\nAll your devices will be signed out. If you did not ask for this, you can ignore this email.`,
});

export const mfaDisabledMail = (to: string): Mail => ({
  to,
  subject: "Two-step verification was turned off",
  text: `Two-step verification is now off for your ATEION Wayfinders account. Logging in needs only your password or Google account.\n\nIf this was not you, reset your password now: ${env.CLIENT_URL}/forgot-password`,
});
