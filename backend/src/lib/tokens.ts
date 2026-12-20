import { SignJWT, jwtVerify } from "jose";
import { env } from "@/config/env.js";

export const ACCESS_COOKIE = "wf_access";
export const ACCESS_TTL_SECONDS = 15 * 60;

const secret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);

export const MFA_CHALLENGE_TTL_SECONDS = 5 * 60;

// "typ" keeps one kind of token from being accepted as another.
type TokenType = "access" | "mfa_challenge" | "waitlist_leave";

const sign = (type: TokenType, subject: string, ttlSeconds: number) =>
  new SignJWT({ typ: type })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(subject)
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(secret);

const verify = async (type: TokenType, token: string): Promise<string | null> => {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    return payload.typ === type ? (payload.sub ?? null) : null;
  } catch {
    return null;
  }
};

/** The token only identifies a session. Roles and status are read from the database. */
export const signAccessToken = (sessionId: string) => sign("access", sessionId, ACCESS_TTL_SECONDS);

/** Returns the session id, or null when the token is invalid, expired or of another kind. */
export const verifyAccessToken = (token: string) => verify("access", token);

/** Proves the password was correct while the authenticator code is still to come. */
export const signMfaChallenge = (userId: string) =>
  sign("mfa_challenge", userId, MFA_CHALLENGE_TTL_SECONDS);

export const verifyMfaChallenge = (token: string) => verify("mfa_challenge", token);

/** For the "leave the waitlist" link in the email. It can do nothing else. */
export const signWaitlistLeave = (entryId: string) =>
  sign("waitlist_leave", entryId, 400 * 24 * 60 * 60);

export const verifyWaitlistLeave = (token: string) => verify("waitlist_leave", token);
