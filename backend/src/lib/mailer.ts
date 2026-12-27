import { env } from "@/config/env.js";

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/**
 * The only way the app sends email. The console transport prints the message, links included,
 * and env.ts refuses it in production. A real provider (Resend) is added here later.
 */
export const sendMail = async (mail: Mail): Promise<void> => {
  if (env.MAIL_TRANSPORT === "console") {
    // eslint-disable-next-line no-console -- development transport
    console.info(
      `\n----- EMAIL (development only) -----\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n-----------------------------------\n`,
    );
  }
};
