import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "@/app.js";
import { decrypt } from "@/lib/crypto.js";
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
  tokenFrom,
} from "./helpers.js";

vi.mock("@/lib/mailer.js", async () => (await import("./helpers.js")).mailerMock);

describe.runIf(integrationEnabled)("auth (database)", () => {
  beforeAll(resetDatabase);
  beforeEach(() => void (sent.length = 0));
  afterAll(() => prisma.$disconnect());

  it("signs up with a confirmed email, then signs in with httpOnly cookies", async () => {
    const email = newEmail();
    await request(app)
      .post("/api/auth/register")
      .send({
        email,
        password: PASSWORD,
        displayName: "Asha",
        adultDeclared: true,
        acceptTerms: true,
      })
      .expect(201);

    const login = () => request(app).post("/api/auth/login").send({ email, password: PASSWORD });
    expect((await login()).status).toBe(403); // email not confirmed yet

    const token = tokenFrom(sent[0]);
    await request(app).post("/api/auth/verify-email").send({ token }).expect(200);
    await request(app).post("/api/auth/verify-email").send({ token }).expect(400); // only once

    const res = await login().expect(200);
    expect(res.body.data.user).toMatchObject({ email, roles: ["learner"], emailVerified: true });
    const cookies = ([] as string[]).concat(res.headers["set-cookie"] ?? []);
    expect(cookies.every((c) => /HttpOnly/i.test(c))).toBe(true);
    expect(cookies.find((c) => c.startsWith("wf_refresh="))).toMatch(/Path=\/api\/auth/);

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(user.adultDeclaredAt).not.toBeNull();
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
  });

  it("refuses sign-up without the 18+ declaration", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        email: newEmail(),
        password: PASSWORD,
        displayName: "A",
        adultDeclared: false,
        acceptTerms: true,
      })
      .expect(400);
    expect(res.body.data.errors[0].field).toBe("adultDeclared");
  });

  it.each(["nine char", "1234567890", "Password@123", "asha.verma1999"])(
    "refuses the weak password %s at sign-up",
    async (password) => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({
          email: "asha.verma@example.test",
          password,
          displayName: "Asha Verma",
          adultDeclared: true,
          acceptTerms: true,
        })
        .expect(400);
      expect(res.body.data.errors).toEqual([expect.objectContaining({ field: "password" })]);
    },
  );

  it("refuses a reset to the person's own email, and keeps the link usable", async () => {
    const email = await registerAndVerify(`rohan.kulkarni.${Date.now()}@example.test`);
    sent.length = 0;
    await request(app).post("/api/auth/forgot-password").send({ email }).expect(200);
    const token = tokenFrom(sent[0]);
    const reset = (password: string) =>
      request(app).post("/api/auth/reset-password").send({ token, password });
    await reset("RohanKulkarni99").expect(400);
    await reset("blue mango umbrella").expect(200);
  });

  it("does not reveal whether an email is registered", async () => {
    const email = await registerAndVerify();
    sent.length = 0;
    const again = await request(app).post("/api/auth/register").send({
      email,
      password: PASSWORD,
      displayName: "B",
      adultDeclared: true,
      acceptTerms: true,
    });
    expect(again.status).toBe(201);
    expect(sent[0]?.subject).toMatch(/already have/);
    expect(await prisma.user.count({ where: { email } })).toBe(1);

    const wrong = await request(app)
      .post("/api/auth/login")
      .send({ email, password: "wrong password" });
    const unknown = await request(app)
      .post("/api/auth/login")
      .send({ email: newEmail(), password: "wrong password" });
    expect(wrong.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it("returns the user, rotates the refresh token and ends a session whose old token is reused", async () => {
    const agent = await signIn(await registerAndVerify());
    await agent.get("/api/auth/me").expect(200);

    const original = await prisma.authSession.findFirstOrThrow({ orderBy: { createdAt: "desc" } });
    const refreshed = await agent.post("/api/auth/refresh").expect(200);
    expect(cookieNames(refreshed)).toEqual(["wf_access", "wf_refresh"]);

    // Replay the first refresh token, as a thief would.
    const stale = `wf_refresh=${original.id}.not-the-current-secret`;
    await request(app).post("/api/auth/refresh").set("Cookie", stale).expect(401);
    await agent.get("/api/auth/me").expect(401); // the whole session is ended
  });

  it("signs out, and the old cookie stops working", async () => {
    const email = await registerAndVerify();
    const login = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
    const access = ([] as string[])
      .concat(login.headers["set-cookie"] ?? [])
      .find((c) => c.startsWith("wf_access="))!
      .split(";")[0]!;

    await request(app).get("/api/auth/me").set("Cookie", access).expect(200);
    await request(app).post("/api/auth/logout").set("Cookie", access).expect(200);
    await request(app).get("/api/auth/me").set("Cookie", access).expect(401);
  });

  it("resets a password, signs out other devices and uses each link once", async () => {
    const email = await registerAndVerify();
    const device = await signIn(email);
    sent.length = 0;

    await request(app).post("/api/auth/forgot-password").send({ email }).expect(200);
    await request(app).post("/api/auth/forgot-password").send({ email: newEmail() }).expect(200);
    expect(sent).toHaveLength(1);

    const token = tokenFrom(sent[0]);
    const newPassword = "a brand new passphrase";
    await request(app)
      .post("/api/auth/reset-password")
      .send({ token, password: newPassword })
      .expect(200);
    await request(app)
      .post("/api/auth/reset-password")
      .send({ token, password: newPassword })
      .expect(400);

    await device.get("/api/auth/me").expect(401);
    await request(app).post("/api/auth/login").send({ email, password: PASSWORD }).expect(401);
    await request(app).post("/api/auth/login").send({ email, password: newPassword }).expect(200);
  });

  it("sets up two-step verification and requires it at sign-in, refusing a reused code", async () => {
    const email = await registerAndVerify();
    const agent = await signIn(email);

    const { secret } = (await agent.post("/api/auth/mfa/setup").expect(200)).body.data;
    const stored = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(stored.mfaSecretEncrypted).not.toContain(secret); // encrypted at rest
    expect(decrypt(stored.mfaSecretEncrypted!)).toBe(secret);

    await agent.post("/api/auth/mfa/enable").send({ code: "000000" }).expect(401);
    const step = currentStep();
    await agent
      .post("/api/auth/mfa/enable")
      .send({ code: totpCode(secret, step) })
      .expect(200);

    const first = await request(app)
      .post("/api/auth/login")
      .send({ email, password: PASSWORD })
      .expect(200);
    expect(first.body.data.mfaRequired).toBe(true);
    expect(cookieNames(first)).toEqual([]); // no session before the code

    const challengeToken = first.body.data.challengeToken;
    const reused = { challengeToken, code: totpCode(secret, step) };
    await request(app).post("/api/auth/login/mfa").send(reused).expect(401);

    const fresh = { challengeToken, code: totpCode(secret, step + 1) };
    const done = await request(app).post("/api/auth/login/mfa").send(fresh).expect(200);
    expect(done.body.data.user.mfaEnabled).toBe(true);
    await request(app).post("/api/auth/login/mfa").send(fresh).expect(401); // same code again
  });

  it("limits repeated sign-in attempts for one email", async () => {
    const email = newEmail();
    const attempt = () => request(app).post("/api/auth/login").send({ email, password: "wrong" });
    for (let i = 0; i < 10; i++) expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(429);
  });
});
