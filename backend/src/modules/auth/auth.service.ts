import { isStaff, permissionsOf } from "@/config/permissions.js";
import { decrypt, encrypt, randomCode, randomToken, safeEqual, sha256 } from "@/lib/crypto.js";
import { isGoogleSignInEnabled, verifyGoogleIdToken } from "@/lib/google.js";
import { sendMail } from "@/lib/mailer.js";
import { hashPassword, verifyPassword } from "@/lib/password.js";
import { prisma } from "@/lib/prisma.js";
import { signAccessToken, signMfaChallenge, verifyMfaChallenge } from "@/lib/tokens.js";
import { generateTotpSecret, matchTotp, totpUri } from "@/lib/totp.js";
import type { AuthTokenPurpose, Prisma } from "@/generated/prisma/client.js";
import { ApiError } from "@/utils/ApiError.js";
import { PASSWORD_MESSAGES, isPersonalPassword } from "@/utils/passwordRules.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { SESSION_TTL_DAYS } from "./auth.cookies.js";
import {
  alreadyRegisteredMail,
  mfaDisabledMail,
  resetPasswordMail,
  verifyEmailMail,
} from "./auth.emails.js";
import type { AuthUser, GoogleLoginResult, LoginResult, SessionTokens } from "./auth.types.js";
import type {
  GoogleLoginBody,
  LoginBody,
  MfaDisableBody,
  MfaLoginBody,
  RegisterBody,
  ResetPasswordBody,
} from "./auth.validators.js";

/** Version of the terms a user accepts at sign-up. Change it when the legal text changes. */
export const TERMS_VERSION = "2026-12";

const HOUR = 60 * 60 * 1000;
const LINK_TTL: Record<AuthTokenPurpose, number> = {
  email_verify: 24 * HOUR,
  password_reset: HOUR,
};
const RECOVERY_CODE_COUNT = 10;

const INVALID_LOGIN = "Email or password is incorrect";
const INVALID_LINK = "This link is invalid or has expired. Please ask for a new one.";
const MFA_ALREADY_ON = "Two-step verification is already on";

const authUserSelect = {
  id: true,
  email: true,
  displayName: true,
  emailVerifiedAt: true,
  mfaEnabledAt: true,
  roles: { select: { role: true } },
} as const;

type AuthUserRow = Prisma.UserGetPayload<{ select: typeof authUserSelect }>;

const toAuthUser = ({ emailVerifiedAt, mfaEnabledAt, roles, ...user }: AuthUserRow): AuthUser => ({
  ...user,
  emailVerified: emailVerifiedAt !== null,
  mfaEnabled: mfaEnabledAt !== null,
  roles: roles.map(({ role }) => role),
  permissions: permissionsOf(roles.map(({ role }) => role)),
});

/** Replaces any unused link of the same kind, so only the newest one works. */
const createLinkToken = async (
  tx: Prisma.TransactionClient,
  userId: string,
  purpose: AuthTokenPurpose,
) => {
  const token = randomToken();
  await tx.authToken.deleteMany({ where: { userId, purpose, usedAt: null } });
  await tx.authToken.create({
    data: {
      userId,
      purpose,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + LINK_TTL[purpose]),
    },
  });
  return token;
};

/** Marks the link used and returns its user. The update is conditional, so a link works once. */
const consumeLinkToken = async (
  tx: Prisma.TransactionClient,
  token: string,
  purpose: AuthTokenPurpose,
) => {
  const record = await tx.authToken.findUnique({
    where: { tokenHash: sha256(token) },
    select: { id: true, userId: true, purpose: true, expiresAt: true },
  });
  if (!record || record.purpose !== purpose || record.expiresAt <= new Date()) {
    throw new ApiError(INVALID_LINK, STATUS_CODES.BAD_REQUEST);
  }
  const { count } = await tx.authToken.updateMany({
    where: { id: record.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  if (count !== 1) throw new ApiError(INVALID_LINK, STATUS_CODES.BAD_REQUEST);
  return record.userId;
};

const createSession = async (userId: string): Promise<SessionTokens> => {
  const secret = randomToken();
  const [session] = await prisma.$transaction([
    prisma.authSession.create({
      data: {
        userId,
        refreshTokenHash: sha256(secret),
        expiresAt: new Date(Date.now() + SESSION_TTL_DAYS * 24 * HOUR),
      },
      select: { id: true },
    }),
    prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } }),
  ]);
  return {
    accessToken: await signAccessToken(session.id),
    refreshToken: `${session.id}.${secret}`,
  };
};

const loadAuthUser = async (userId: string) =>
  toAuthUser(
    await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: authUserSelect }),
  );

/**
 * The last step of every sign-in method, after the user has been identified: suspended
 * accounts stop here, and accounts with two-step verification get a challenge, not a session.
 */
const startSession = async (userId: string): Promise<LoginResult> => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { status: true, mfaEnabledAt: true },
  });
  if (user.status !== "active") throw new ApiError(INVALID_LOGIN, STATUS_CODES.UNAUTHORIZED);
  if (user.mfaEnabledAt) {
    return { mfaRequired: true, challengeToken: await signMfaChallenge(userId) };
  }
  return {
    mfaRequired: false,
    tokens: await createSession(userId),
    user: await loadAuthUser(userId),
  };
};

/** Replaces all recovery codes. They are returned once, as XXXXX-XXXXX, and stored hashed. */
const replaceRecoveryCodes = async (userId: string) => {
  const codes = Array.from({ length: RECOVERY_CODE_COUNT }, () => randomCode());
  await prisma.$transaction([
    prisma.mfaRecoveryCode.deleteMany({ where: { userId } }),
    prisma.mfaRecoveryCode.createMany({
      data: codes.map((code) => ({ userId, codeHash: sha256(code) })),
    }),
  ]);
  return codes.map((code) => `${code.slice(0, 5)}-${code.slice(5)}`);
};

/** The update is conditional, so each recovery code works once. */
const useRecoveryCode = async (userId: string, code: string) => {
  const { count } = await prisma.mfaRecoveryCode.updateMany({
    where: { userId, codeHash: sha256(code), usedAt: null },
    data: { usedAt: new Date() },
  });
  if (count !== 1) {
    throw new ApiError(
      "That recovery code is not correct or was already used",
      STATUS_CODES.UNAUTHORIZED,
    );
  }
};

/** Checks the code, refuses one that was already used, and records it in the same update. */
const acceptTotp = async (
  userId: string,
  secret: string,
  code: string,
  lastUsedStep: number | null,
  extra: Prisma.UserUpdateManyMutationInput = {},
) => {
  const invalid = () =>
    new ApiError("That code is not correct. Try the newest one.", STATUS_CODES.UNAUTHORIZED);
  const step = matchTotp(secret, code);
  if (step === null || (lastUsedStep !== null && step <= lastUsedStep)) throw invalid();

  const { count } = await prisma.user.updateMany({
    where: {
      id: userId,
      OR: [{ mfaLastUsedStep: null }, { mfaLastUsedStep: { lt: step } }],
    },
    data: { ...extra, mfaLastUsedStep: step },
  });
  if (count !== 1) throw invalid();
};

const loadMfaState = (userId: string) =>
  prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { mfaSecretEncrypted: true, mfaEnabledAt: true, mfaLastUsedStep: true },
  });

export const authService = {
  /** Replies the same way whether or not the email is registered; the email itself tells the owner. */
  async register(body: RegisterBody): Promise<void> {
    // Hash first in both cases, so the reply time does not reveal whether the email exists.
    const passwordHash = await hashPassword(body.password);
    const existing = await prisma.user.findUnique({
      where: { email: body.email },
      select: { id: true },
    });
    if (existing) {
      await sendMail(alreadyRegisteredMail(body.email));
      return;
    }

    const now = new Date();
    const token = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: body.email,
          displayName: body.displayName,
          passwordHash,
          adultDeclaredAt: now,
          termsAcceptedAt: now,
          termsVersion: TERMS_VERSION,
          roles: { create: { role: "learner" } },
        },
        select: { id: true },
      });
      return createLinkToken(tx, user.id, "email_verify");
    });
    await sendMail(verifyEmailMail(body.email, token));
  },

  async verifyEmail(token: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const userId = await consumeLinkToken(tx, token, "email_verify");
      await tx.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
    });
  },

  async resendVerification(email: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, status: true, emailVerifiedAt: true },
    });
    if (!user || user.status !== "active" || user.emailVerifiedAt) return;
    const token = await prisma.$transaction((tx) => createLinkToken(tx, user.id, "email_verify"));
    await sendMail(verifyEmailMail(user.email, token));
  },

  async login({ email, password }: LoginBody): Promise<LoginResult> {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, status: true, emailVerifiedAt: true },
    });
    const passwordOk = await verifyPassword(user?.passwordHash ?? null, password);
    if (!user || !passwordOk || user.status !== "active") {
      throw new ApiError(INVALID_LOGIN, STATUS_CODES.UNAUTHORIZED);
    }
    if (!user.emailVerifiedAt) {
      throw new ApiError(
        "Please confirm your email first. We can send you a new link.",
        STATUS_CODES.FORBIDDEN,
      );
    }
    return startSession(user.id);
  },

  /**
   * Signs in with Google, linking to an account with the same email (Google has verified it).
   * A new account needs the same 18+ declaration and terms as a password sign-up.
   */
  async loginWithGoogle(body: GoogleLoginBody): Promise<GoogleLoginResult> {
    if (!isGoogleSignInEnabled()) {
      throw new ApiError("Google sign-in is not available yet", STATUS_CODES.SERVICE_UNAVAILABLE);
    }
    const profile = await verifyGoogleIdToken(body.idToken);
    if (!profile) {
      throw new ApiError(
        "Google sign-in did not work. Please try again.",
        STATUS_CODES.UNAUTHORIZED,
      );
    }

    const account = await prisma.account.findUnique({
      where: {
        provider_providerAccountId: { provider: "google", providerAccountId: profile.sub },
      },
      select: { userId: true },
    });
    if (account) return startSession(account.userId);

    const googleAccount = { provider: "google", providerAccountId: profile.sub };
    const existing = await prisma.user.findUnique({
      where: { email: profile.email },
      select: { id: true, emailVerifiedAt: true },
    });

    if (existing) {
      const now = new Date();
      await prisma.$transaction(async (tx) => {
        await tx.account.create({ data: { ...googleAccount, userId: existing.id } });
        if (!existing.emailVerifiedAt) {
          // Someone else may have signed up with this email and never confirmed it. Their
          // password and sessions must not survive the real owner proving the email.
          await tx.user.update({
            where: { id: existing.id },
            data: { emailVerifiedAt: now, passwordHash: null },
          });
          await tx.authSession.updateMany({
            where: { userId: existing.id, revokedAt: null },
            data: { revokedAt: now },
          });
        }
      });
      return startSession(existing.id);
    }

    if (body.adultDeclared !== true || body.acceptTerms !== true) return { signUpRequired: true };

    const now = new Date();
    const user = await prisma.user.create({
      data: {
        email: profile.email,
        emailVerifiedAt: now,
        displayName: (profile.name ?? profile.email.split("@")[0] ?? "Learner").slice(0, 120),
        adultDeclaredAt: now,
        termsAcceptedAt: now,
        termsVersion: TERMS_VERSION,
        roles: { create: { role: "learner" } },
        accounts: { create: googleAccount },
      },
      select: { id: true },
    });
    return startSession(user.id);
  },

  /** Second sign-in step: a code from the app, or one recovery code. */
  async loginWithMfa({ challengeToken, code, recoveryCode }: MfaLoginBody) {
    const userId = await verifyMfaChallenge(challengeToken);
    if (!userId) {
      throw new ApiError("Your sign-in timed out. Please start again.", STATUS_CODES.UNAUTHORIZED);
    }
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { status: true, mfaSecretEncrypted: true, mfaEnabledAt: true, mfaLastUsedStep: true },
    });
    if (!user || user.status !== "active" || !user.mfaEnabledAt || !user.mfaSecretEncrypted) {
      throw new ApiError(INVALID_LOGIN, STATUS_CODES.UNAUTHORIZED);
    }
    if (recoveryCode) {
      await useRecoveryCode(userId, recoveryCode);
    } else {
      await acceptTotp(userId, decrypt(user.mfaSecretEncrypted), code ?? "", user.mfaLastUsedStep);
    }
    return { tokens: await createSession(userId), user: await loadAuthUser(userId) };
  },

  /** Rotates the refresh token. A token that was already replaced ends the session: it may be stolen. */
  async refresh(refreshToken: string | undefined): Promise<SessionTokens> {
    const expired = () => new ApiError("Please sign in again", STATUS_CODES.UNAUTHORIZED);
    const [sessionId, secret] = refreshToken?.split(".") ?? [];
    if (!sessionId || !secret || !/^[0-9a-f-]{36}$/.test(sessionId)) throw expired();

    const session = await prisma.authSession.findFirst({
      where: {
        id: sessionId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { status: "active" },
      },
      select: { refreshTokenHash: true },
    });
    if (!session) throw expired();
    if (!safeEqual(session.refreshTokenHash, sha256(secret))) {
      await prisma.authSession.update({
        where: { id: sessionId },
        data: { revokedAt: new Date() },
      });
      throw expired();
    }

    const nextSecret = randomToken();
    const { count } = await prisma.authSession.updateMany({
      where: { id: sessionId, refreshTokenHash: session.refreshTokenHash, revokedAt: null },
      data: { refreshTokenHash: sha256(nextSecret) },
    });
    if (count !== 1) throw expired();
    return {
      accessToken: await signAccessToken(sessionId),
      refreshToken: `${sessionId}.${nextSecret}`,
    };
  },

  async logout(sessionId: string): Promise<void> {
    await prisma.authSession.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async forgotPassword(email: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, status: true },
    });
    if (!user || user.status !== "active") return;
    const token = await prisma.$transaction((tx) => createLinkToken(tx, user.id, "password_reset"));
    await sendMail(resetPasswordMail(user.email, token));
  },

  /** Also confirms the email (the link proved access to it) and signs out every device. */
  async resetPassword({ token, password }: ResetPasswordBody): Promise<void> {
    const passwordHash = await hashPassword(password);
    await prisma.$transaction(async (tx) => {
      const userId = await consumeLinkToken(tx, token, "password_reset");
      const owner = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { email: true, displayName: true },
      });
      // Undoes the transaction, so the link still works for a better password.
      if (isPersonalPassword(password, [owner.email, owner.displayName])) {
        throw new ApiError(PASSWORD_MESSAGES.personal, STATUS_CODES.BAD_REQUEST);
      }
      const now = new Date();
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash, emailVerifiedAt: now },
      });
      await tx.authSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
    });
  },

  me: loadAuthUser,

  /** Step 1: create a secret for the authenticator app. It is not active until confirmed. */
  async startMfaSetup(userId: string) {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true, mfaEnabledAt: true },
    });
    if (user.mfaEnabledAt) throw new ApiError(MFA_ALREADY_ON, STATUS_CODES.CONFLICT);
    const secret = generateTotpSecret();
    await prisma.user.update({
      where: { id: userId },
      data: { mfaSecretEncrypted: encrypt(secret) },
    });
    return { secret, otpauthUrl: totpUri(secret, user.email) };
  },

  /** Step 2: a correct code from the app switches it on and returns the recovery codes, once. */
  async enableMfa(userId: string, code: string) {
    const user = await loadMfaState(userId);
    if (user.mfaEnabledAt) throw new ApiError(MFA_ALREADY_ON, STATUS_CODES.CONFLICT);
    if (!user.mfaSecretEncrypted) {
      throw new ApiError("Start the setup first", STATUS_CODES.BAD_REQUEST);
    }
    await acceptTotp(userId, decrypt(user.mfaSecretEncrypted), code, user.mfaLastUsedStep, {
      mfaEnabledAt: new Date(),
    });
    return { recoveryCodes: await replaceRecoveryCodes(userId) };
  },

  /** New recovery codes replace all old ones. Needs a current code from the app. */
  async regenerateRecoveryCodes(userId: string, code: string) {
    const user = await loadMfaState(userId);
    if (!user.mfaEnabledAt || !user.mfaSecretEncrypted) {
      throw new ApiError("Turn on two-step verification first", STATUS_CODES.BAD_REQUEST);
    }
    await acceptTotp(userId, decrypt(user.mfaSecretEncrypted), code, user.mfaLastUsedStep);
    return { recoveryCodes: await replaceRecoveryCodes(userId) };
  },

  /**
   * For learners, who may choose. Staff cannot: their tools depend on it. A recovery code works
   * too, so a lost phone does not lock this choice.
   */
  async disableMfa(userId: string, { code, recoveryCode }: MfaDisableBody): Promise<void> {
    const { email, roles, ...mfa } = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        email: true,
        roles: { select: { role: true } },
        mfaSecretEncrypted: true,
        mfaEnabledAt: true,
        mfaLastUsedStep: true,
      },
    });
    if (isStaff(roles.map(({ role }) => role))) {
      throw new ApiError(
        "Staff accounts must keep two-step verification on",
        STATUS_CODES.FORBIDDEN,
      );
    }
    if (!mfa.mfaEnabledAt || !mfa.mfaSecretEncrypted) {
      throw new ApiError("Two-step verification is already off", STATUS_CODES.CONFLICT);
    }
    if (recoveryCode) {
      await useRecoveryCode(userId, recoveryCode);
    } else {
      await acceptTotp(userId, decrypt(mfa.mfaSecretEncrypted), code ?? "", mfa.mfaLastUsedStep);
    }
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { mfaSecretEncrypted: null, mfaEnabledAt: null, mfaLastUsedStep: null },
      }),
      prisma.mfaRecoveryCode.deleteMany({ where: { userId } }),
    ]);
    await sendMail(mfaDisabledMail(email));
  },
};
