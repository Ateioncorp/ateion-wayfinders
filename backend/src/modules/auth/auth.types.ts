import type { Permission } from "@/config/permissions.js";
import type { PlatformRole } from "@/generated/prisma/client.js";

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  mfaEnabled: boolean;
  roles: PlatformRole[];
  permissions: Permission[];
}

export interface SessionTokens {
  accessToken: string;
  /** "<session id>.<secret>": only a hash of the secret is stored. */
  refreshToken: string;
}

export type LoginResult =
  | { mfaRequired: false; tokens: SessionTokens; user: AuthUser }
  | { mfaRequired: true; challengeToken: string };

/** A new Google user must first confirm they are 18+ and accept the terms. */
export type GoogleLoginResult = LoginResult | { signUpRequired: true };
