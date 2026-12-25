import type { Mail } from "@/lib/mailer.js";
import { clientLink, brandEmail } from "@/lib/emailTemplates.js";

export const verifyEmailMail = (to: string, token: string): Mail =>
  brandEmail({
    to,
    subject: "Confirm your email for ATEION Wayfinders",
    heading: "Confirm your email",
    paragraphs: [
      "Welcome to ATEION Wayfinders. Confirm your email with this link, valid for 24 hours.",
      "If you did not sign up, you can ignore this email.",
    ],
    action: { label: "Confirm email", url: clientLink("/verify-email", token) },
  });

export const alreadyRegisteredMail = (to: string): Mail =>
  brandEmail({
    to,
    subject: "You already have an ATEION Wayfinders account",
    heading: "You already have an account",
    paragraphs: [
      "Someone tried to sign up with this email, but it already has an account.",
      "Sign in or reset your password from the links on the site. If this was not you, you can ignore this email.",
    ],
    action: { label: "Sign in", url: clientLink("/login") },
  });

export const resetPasswordMail = (to: string, token: string): Mail =>
  brandEmail({
    to,
    subject: "Reset your ATEION Wayfinders password",
    heading: "Reset your password",
    paragraphs: [
      "Choose a new password with this link, valid for 1 hour.",
      "All your devices will be signed out. If you did not ask for this, you can ignore this email.",
    ],
    action: { label: "Choose a new password", url: clientLink("/reset-password", token) },
  });

export const mfaDisabledMail = (to: string): Mail =>
  brandEmail({
    to,
    subject: "Two-step verification was turned off",
    heading: "Two-step verification is off",
    paragraphs: [
      "Two-step verification is now off for your ATEION Wayfinders account. Logging in needs only your password or Google account.",
      "If this was not you, reset your password now.",
    ],
    action: { label: "Reset your password", url: clientLink("/forgot-password") },
  });
