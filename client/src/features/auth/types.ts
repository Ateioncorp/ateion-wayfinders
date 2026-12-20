import type { AuthUser } from "@/lib/session";

export type { AuthUser };

export type LoginResult =
  { mfaRequired: false; user: AuthUser } | { mfaRequired: true; challengeToken: string };

/** A new Google user must first confirm they are 18+ and accept the terms. */
export type GoogleLoginResult = LoginResult | { signUpRequired: true };

export interface MfaSetup {
  secret: string;
  otpauthUrl: string;
}

export interface RecoveryCodes {
  recoveryCodes: string[];
}
