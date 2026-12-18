import request from "supertest";
import { app } from "@/app.js";
import type { Mail } from "@/lib/mailer.js";
import { prisma } from "@/lib/prisma.js";

/**
 * Integration tests need TEST_DATABASE_URL with migrations applied. They empty its tables.
 * Each test file mocks the mailer into `sent`:
 *   vi.mock("@/lib/mailer.js", async () => (await import("./helpers.js")).mailerMock);
 */
export const integrationEnabled = Boolean(process.env.TEST_DATABASE_URL);
export const PASSWORD = "correct horse battery";

export const sent: Mail[] = [];
export const mailerMock = { sendMail: async (mail: Mail) => void sent.push(mail) };

export const tokenFrom = (mail: Mail | undefined) =>
  /token=([\w-]+)/.exec(mail?.text ?? "")?.[1] ?? "";

export const setCookies = (res: request.Response) =>
  ([] as string[]).concat(res.headers["set-cookie"] ?? []);
export const cookieNames = (res: request.Response) =>
  setCookies(res).map((cookie) => cookie.split("=")[0]);

let counter = 0;
export const newEmail = () => `user${++counter}-${Date.now()}@example.test`;

export const resetDatabase = async () => {
  const [{ db }] = await prisma.$queryRaw<[{ db: string }]>`select current_database() as db`;
  if (!db.includes("test"))
    throw new Error(`Refusing to empty "${db}": use a database named *test*`);
  await prisma.$executeRaw`TRUNCATE users, rate_limit_hits CASCADE`;
};

export const registerAndVerify = async (email = newEmail()) => {
  await request(app)
    .post("/api/auth/register")
    .send({
      email,
      password: PASSWORD,
      displayName: "Test",
      adultDeclared: true,
      acceptTerms: true,
    })
    .expect(201);
  await request(app)
    .post("/api/auth/verify-email")
    .send({ token: tokenFrom(sent.at(-1)) })
    .expect(200);
  return email;
};

/** An agent that keeps the session cookies. */
export const signIn = async (email: string) => {
  const agent = request.agent(app);
  await agent.post("/api/auth/login").send({ email, password: PASSWORD }).expect(200);
  return agent;
};
