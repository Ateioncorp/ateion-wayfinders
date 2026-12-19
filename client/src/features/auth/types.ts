export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  mfaEnabled: boolean;
  roles: string[];
}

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
