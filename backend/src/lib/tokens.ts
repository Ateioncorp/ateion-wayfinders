import { SignJWT, jwtVerify } from "jose";
import { env } from "@/config/env.js";

export const ACCESS_COOKIE = "wf_access";
export const ACCESS_TTL_SECONDS = 15 * 60;

const secret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);

/** The token only identifies a session. Roles and status are read from the database. */
export const signAccessToken = (sessionId: string): Promise<string> =>
  new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setJti(sessionId)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(secret);

/** Returns the session id, or null when the token is invalid or expired. */
export const verifyAccessToken = async (token: string): Promise<string | null> => {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    return payload.jti ?? null;
  } catch {
    return null;
  }
};
