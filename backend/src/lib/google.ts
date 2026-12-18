import { OAuth2Client } from "google-auth-library";
import { env } from "@/config/env.js";

export interface GoogleProfile {
  /** Google's permanent account id. */
  sub: string;
  email: string;
  name: string | undefined;
}

const client = new OAuth2Client();

export const isGoogleSignInEnabled = () => env.GOOGLE_CLIENT_ID !== undefined;

/**
 * Checks the ID token from Google's sign-in button: signature, expiry and that it was issued
 * for our client. Returns null when it is not valid or the email is not verified by Google.
 */
export const verifyGoogleIdToken = async (idToken: string): Promise<GoogleProfile | null> => {
  if (!env.GOOGLE_CLIENT_ID) return null;
  try {
    const ticket = await client.verifyIdToken({ idToken, audience: env.GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified !== true) return null;
    return { sub: payload.sub, email: payload.email, name: payload.name };
  } catch {
    return null;
  }
};
