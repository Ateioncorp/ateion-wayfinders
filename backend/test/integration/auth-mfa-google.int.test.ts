import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "@/app.js";
import { isGoogleSignInEnabled, verifyGoogleIdToken } from "@/lib/google.js";
import { prisma } from "@/lib/prisma.js";
import { currentStep, totpCode } from "@/lib/totp.js";
import {
  PASSWORD,
  cookieNames,
  integrationEnabled,
  newEmail,
  registerAndVerify,
  resetDatabase,
  sent,
  signIn,
} from "./helpers.js";

vi.mock("@/lib/mailer.js", async () => (await import("./helpers.js")).mailerMock);
vi.mock("@/lib/google.js", () => ({
  isGoogleSignInEnabled: vi.fn(),
  verifyGoogleIdToken: vi.fn(),
}));

/** Turns MFA on for a signed-in agent; returns what a later sign-in needs. */
const enableMfa = async (agent: ReturnType<typeof request.agent>) => {
  const { secret } = (await agent.post("/api/auth/mfa/setup").expect(200)).body.data;
  const step = currentStep();
  const res = await agent
    .post("/api/auth/mfa/enable")
    .send({ code: totpCode(secret, step) })
    .expect(200);
  return { secret, step, recoveryCodes: res.body.data.recoveryCodes as string[] };
};

const startLogin = async (email: string) =>
  (await request(app).post("/api/auth/login").send({ email, password: PASSWORD }).expect(200)).body
    .data.challengeToken as string;

describe.runIf(integrationEnabled)("recovery codes and admin reset (database)", () => {
  beforeAll(resetDatabase);
  beforeEach(() => void (sent.length = 0));
  afterAll(() => prisma.$disconnect());

  it("gives 10 one-time recovery codes, stored hashed", async () => {
    const email = await registerAndVerify();
    const { recoveryCodes } = await enableMfa(await signIn(email));
    expect(recoveryCodes).toHaveLength(10);
    expect(recoveryCodes[0]).toMatch(/^[A-Z2-9]{5}-[A-Z2-9]{5}$/);

    const stored = await prisma.mfaRecoveryCode.findMany({ where: { user: { email } } });
    expect(stored.some((row) => recoveryCodes.join().includes(row.codeHash))).toBe(false);

    const code = recoveryCodes[0]!.toLowerCase().replace("-", " "); // forgiving input
    const use = async () =>
      request(app)
        .post("/api/auth/login/mfa")
        .send({ challengeToken: await startLogin(email), recoveryCode: code });
    expect((await use()).status).toBe(200);
    expect((await use()).status).toBe(401); // used up
  });

  it("refuses both or neither of code and recovery code", async () => {
    const res = await request(app)
      .post("/api/auth/login/mfa")
      .send({ challengeToken: "x", code: "123456", recoveryCode: "ABCDE-23456" })
      .expect(400);
    expect(res.body.data.errors[0].field).toBe("code");
  });

  it("replaces all recovery codes when new ones are made", async () => {
    const email = await registerAndVerify();
    const agent = await signIn(email);
    const { secret, step, recoveryCodes } = await enableMfa(agent);

    const res = await agent
      .post("/api/auth/mfa/recovery-codes")
      .send({ code: totpCode(secret, step + 1) })
      .expect(200);
    expect(res.body.data.recoveryCodes).not.toContain(recoveryCodes[0]);

    const old = { challengeToken: await startLogin(email), recoveryCode: recoveryCodes[0] };
    await request(app).post("/api/auth/login/mfa").send(old).expect(401);
  });

  it("lets a super admin with MFA reset another user's MFA, never their own", async () => {
    const adminEmail = await registerAndVerify();
    const admin = await prisma.user.findUniqueOrThrow({ where: { email: adminEmail } });
    await prisma.userRole.create({ data: { userId: admin.id, role: "super_admin" } });
    const adminAgent = await signIn(adminEmail);

    const targetEmail = await registerAndVerify();
    const targetAgent = await signIn(targetEmail);
    await enableMfa(targetAgent);
    const target = await prisma.user.findUniqueOrThrow({ where: { email: targetEmail } });
    const resetUrl = `/api/admin/users/${target.id}/mfa/reset`;

    // Admin tools need the admin's own MFA first.
    expect((await adminAgent.post(resetUrl)).body.message).toMatch(/two-step/);
    await enableMfa(adminAgent);

    await adminAgent.post(`/api/admin/users/${admin.id}/mfa/reset`).expect(400);
    await targetAgent.post(resetUrl).expect(403); // a learner cannot reset anyone
    await adminAgent.post(resetUrl).expect(200);

    const after = await prisma.user.findUniqueOrThrow({ where: { id: target.id } });
    expect(after.mfaEnabledAt).toBeNull();
    expect(await prisma.mfaRecoveryCode.count({ where: { userId: target.id } })).toBe(0);
    await targetAgent.get("/api/auth/me").expect(401); // signed out everywhere
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: targetEmail, password: PASSWORD });
    expect(login.body.data.mfaRequired).toBe(false);
    expect(await prisma.auditLog.count({ where: { action: "user.mfa_reset" } })).toBe(1);
  });
});

describe.runIf(integrationEnabled)("turning two-step verification off (database)", () => {
  // This file makes many code requests from one address; each test starts with a fresh limit.
  beforeAll(resetDatabase);
  beforeEach(async () => {
    sent.length = 0;
    await prisma.rateLimitHit.deleteMany();
  });
  afterAll(() => prisma.$disconnect());

  it("lets a learner turn it off with a code, and tells them by email", async () => {
    const email = await registerAndVerify();
    const agent = await signIn(email);
    const { secret, step } = await enableMfa(agent);

    await agent.post("/api/auth/mfa/disable").send({}).expect(400);
    await agent
      .post("/api/auth/mfa/disable")
      .send({ code: totpCode(secret, step) }) // already used to turn it on
      .expect(401);
    expect((await agent.get("/api/auth/me")).body.data.mfaEnabled).toBe(true);

    await agent
      .post("/api/auth/mfa/disable")
      .send({ code: totpCode(secret, step + 1) })
      .expect(200);
    expect(sent.at(-1)).toMatchObject({ to: email, subject: expect.stringMatching(/turned off/) });

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(user.mfaSecretEncrypted).toBeNull();
    expect(await prisma.mfaRecoveryCode.count({ where: { userId: user.id } })).toBe(0);
    await signIn(email); // the password alone is enough again
    await agent.post("/api/auth/mfa/disable").send({ code: "123456" }).expect(409);
  });

  it("accepts a recovery code from someone who lost their phone", async () => {
    const agent = await signIn(await registerAndVerify());
    const { recoveryCodes } = await enableMfa(agent);
    const body = { recoveryCode: recoveryCodes[0] };
    await agent.post("/api/auth/mfa/disable").send(body).expect(200);
  });

  it.each(["editor", "reviewer", "admin", "super_admin"] as const)(
    "refuses %s, even with a correct code",
    async (role) => {
      const email = await registerAndVerify();
      const agent = await signIn(email);
      const { recoveryCodes } = await enableMfa(agent);
      const { id } = await prisma.user.findUniqueOrThrow({ where: { email } });
      await prisma.userRole.create({ data: { userId: id, role } });

      const body = { recoveryCode: recoveryCodes[0] };
      await agent.post("/api/auth/mfa/disable").send(body).expect(403);
      expect((await agent.get("/api/auth/me")).body.data.mfaEnabled).toBe(true);
    },
  );

  it("refuses guests", async () => {
    await request(app).post("/api/auth/mfa/disable").send({ code: "123456" }).expect(401);
  });
});

describe.runIf(integrationEnabled)("Google sign-in (database)", () => {
  const enabledMock = vi.mocked(isGoogleSignInEnabled);
  const verifyMock = vi.mocked(verifyGoogleIdToken);
  // The test "ID token" is the profile itself; the real check is in lib/google.ts.
  const token = (email: string, sub = `g-${email}`) => JSON.stringify({ sub, email, name: "Ravi" });
  const google = (idToken: string, consent = false) =>
    request(app)
      .post("/api/auth/google")
      .send({ idToken, ...(consent && { adultDeclared: true, acceptTerms: true }) });

  beforeAll(resetDatabase);
  beforeEach(() => {
    enabledMock.mockReturnValue(true);
    verifyMock.mockImplementation(async (idToken) =>
      idToken === "bad" ? null : JSON.parse(idToken),
    );
  });
  afterAll(() => prisma.$disconnect());

  it("is switched off without a client ID", async () => {
    enabledMock.mockReturnValue(false);
    await google(token(newEmail())).expect(503);
  });

  it("refuses a token Google did not sign", async () => {
    await google("bad").expect(401);
  });

  it("asks a new user for the 18+ declaration before creating the account", async () => {
    const email = newEmail();
    const first = await google(token(email)).expect(200);
    expect(first.body.data).toEqual({ signUpRequired: true });
    expect(await prisma.user.count({ where: { email } })).toBe(0);

    const second = await google(token(email), true).expect(200);
    expect(second.body.data.user).toMatchObject({ email, emailVerified: true, roles: ["learner"] });
    expect(cookieNames(second)).toEqual(["wf_access", "wf_refresh"]);

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(user.passwordHash).toBeNull();
    expect(user.adultDeclaredAt).not.toBeNull();

    await google(token(email)).expect(200); // returning user: no declaration needed
    expect(await prisma.account.count({ where: { userId: user.id } })).toBe(1);
  });

  it("links to an existing confirmed account and keeps its password", async () => {
    const email = await registerAndVerify();
    await google(token(email)).expect(200);
    await request(app).post("/api/auth/login").send({ email, password: PASSWORD }).expect(200);
  });

  it("removes the password of an unconfirmed account someone else created with the email", async () => {
    const email = newEmail();
    await request(app)
      .post("/api/auth/register")
      .send({
        email,
        password: PASSWORD,
        displayName: "Attacker",
        adultDeclared: true,
        acceptTerms: true,
      })
      .expect(201);

    await google(token(email)).expect(200);
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(user.emailVerifiedAt).not.toBeNull();
    expect(user.passwordHash).toBeNull();
    await request(app).post("/api/auth/login").send({ email, password: PASSWORD }).expect(401);
  });

  it("still asks for the authenticator code", async () => {
    const email = await registerAndVerify();
    await enableMfa(await signIn(email));
    const res = await google(token(email)).expect(200);
    expect(res.body.data.mfaRequired).toBe(true);
    expect(cookieNames(res)).toEqual([]);
  });
});
