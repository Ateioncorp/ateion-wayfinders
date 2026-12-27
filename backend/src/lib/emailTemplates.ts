import { env } from "@/config/env.js";
import type { Mail } from "@/lib/mailer.js";

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const linkHtml = (url: string) => escapeHtml(url).replace(/&amp;/g, "&");

interface BrandEmailInput {
  to: string;
  subject: string;
  heading: string;
  paragraphs: string[];
  action?: { label: string; url: string };
  footer?: string;
}

/**
 * One brand for every email we send: night blue, clay and gold. Plain text is the fallback
 * and is what the development transport prints.
 */
export const brandEmail = ({
  to,
  subject,
  heading,
  paragraphs,
  action,
  footer,
}: BrandEmailInput): Mail => {
  const text = [
    heading,
    "",
    ...paragraphs,
    ...(action ? ["", `${action.label}: ${action.url}`] : []),
    ...(footer ? ["", footer] : []),
    "",
    "ATEION Wayfinders",
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f7f1e6;font-family:Arial,Helvetica,sans-serif;color:#16233a;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="background:#16233a;padding:28px 32px;color:#f7f1e6;">
          <p style="margin:0;font-size:13px;letter-spacing:0.14em;text-transform:uppercase;color:#edb057;">ATEION Wayfinders</p>
          <h1 style="margin:10px 0 0;font-size:28px;line-height:1.2;font-family:Georgia,'Times New Roman',serif;">${escapeHtml(heading)}</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:28px 32px;font-size:16px;line-height:1.65;">
          ${paragraphs.map((paragraph) => `<p style="margin:0 0 16px;">${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`).join("\n          ")}
          ${
            action
              ? `<p style="margin:24px 0 8px;"><a href="${linkHtml(action.url)}" style="display:inline-block;background:#c96f4a;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px;">${escapeHtml(action.label)}</a></p>`
              : ""
          }
          ${footer ? `<p style="margin:20px 0 0;font-size:13px;color:#5b6577;">${escapeHtml(footer)}</p>` : ""}
        </td>
      </tr>
      <tr>
        <td style="background:#16233a;padding:18px 32px;color:#c9d1de;font-size:12px;">
          Curated learning resources, chosen by people who teach.
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { to, subject, text, html };
};

export const clientLink = (path: string, token?: string) => {
  const url = new URL(path, env.CLIENT_URL);
  if (token) url.searchParams.set("token", token);
  return url.toString();
};

export const accountDeletedMail = (to: string): Mail =>
  brandEmail({
    to,
    subject: "Your ATEION Wayfinders account is deleted",
    heading: "Your account is deleted",
    paragraphs: [
      "Your account, saved resources, collections and history are deleted. This is the last email we send to this address.",
    ],
  });

export const entitlementGrantedMail = (to: string, planName: string, endsAt: Date | null): Mail =>
  brandEmail({
    to,
    subject: "Premium access added to your account",
    heading: "Premium is open for you",
    paragraphs: [
      `A team member added ${planName} to your account. Nothing was charged.`,
      endsAt
        ? `Access ends on ${endsAt.toISOString().slice(0, 10)} and locks again after that.`
        : "Access stays active until it is revoked.",
    ],
    action: { label: "Open Wayfinders", url: `${env.CLIENT_URL}/home` },
  });

export const betaCohortWelcomeMail = (
  to: string,
  cohortName: string,
  accessEndsAt: Date,
): Mail =>
  brandEmail({
    to,
    subject: "Welcome to the ATEION Wayfinders beta",
    heading: "You are in the beta",
    paragraphs: [
      `You joined ${cohortName}. Premium resources are unlocked while the beta is active, until ${accessEndsAt.toISOString().slice(0, 10)}.`,
      "When the cohort ends, Premium locks again by itself. Your saved library stays yours.",
    ],
    action: { label: "Open Wayfinders", url: `${env.CLIENT_URL}/home` },
  });
