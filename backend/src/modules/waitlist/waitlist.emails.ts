import { env } from "@/config/env.js";
import { brandEmail } from "@/lib/emailTemplates.js";
import type { Mail } from "@/lib/mailer.js";

export const waitlistJoinMail = (
  to: string,
  planName: string,
  leaveToken: string,
): Mail =>
  brandEmail({
    to,
    subject: "You are on the ATEION Wayfinders Premium waitlist",
    heading: "You are on the waitlist",
    paragraphs: [
      `You joined the waitlist for ${planName}. Nothing has been charged, and joining does not commit you to anything. We will email you when Premium opens.`,
      "If you did not join, use the link below to delete the entry.",
    ],
    action: {
      label: "Leave the waitlist",
      url: `${env.CLIENT_URL}/waitlist/leave?${new URLSearchParams({ token: leaveToken })}`,
    },
  });

export const waitlistInviteMail = (to: string, planName: string): Mail =>
  brandEmail({
    to,
    subject: "Your ATEION Wayfinders Premium invitation",
    heading: "Your invitation is ready",
    paragraphs: [
      `You asked to hear when Premium opens for ${planName}. Sign in to see what is available on your account page.`,
      "Nothing is charged unless you choose a paid plan, and the final price with tax is always shown first.",
    ],
    action: { label: "Open Wayfinders", url: `${env.CLIENT_URL}/account` },
  });
