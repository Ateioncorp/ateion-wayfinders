import cookieParser from "cookie-parser";
import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { app as realApp } from "@/app.js";
import { prisma } from "@/lib/prisma.js";
import { ACCESS_COOKIE, signAccessToken } from "@/lib/tokens.js";
import { authenticate, currentUser } from "@/middlewares/authenticate.js";
import { authorize } from "@/middlewares/authorize.js";
import { errorHandler } from "@/middlewares/errorHandler.js";
import { rateLimit } from "@/middlewares/rateLimit.js";
import { validate } from "@/middlewares/validate.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: { authSession: { findFirst: vi.fn() }, rateLimitHit: { upsert: vi.fn() } },
}));

const findSession = vi.mocked(prisma.authSession.findFirst);
const upsertHit = vi.mocked(prisma.rateLimitHit.upsert);

const app = express();
app.use(express.json(), cookieParser());
app.get("/me", authenticate, (req, res) => void res.json(currentUser(req)));
app.get(
  "/plans",
  authenticate,
  authorize("plan:manage"),
  (_req, res) => void res.json({ ok: true }),
);
app.get("/list", validate({ query: z.object({ page: z.coerce.number() }) }), (req, res) => {
  res.json(req.query);
});
app.post("/item", validate({ body: z.object({ name: z.string().min(2) }) }), (req, res) => {
  res.json(req.body);
});
app.get("/limited", rateLimit({ bucket: "test", windowMs: 60_000, max: 2 }), (_req, res) => {
  res.json({ ok: true });
});
app.get("/crash", async () => {
  throw new Error("password=hunter2 at 10.0.0.1");
});
app.use(errorHandler);

const signInAs = async (roles: string[], mfaEnabledAt: Date | null = new Date()) => {
  findSession.mockResolvedValue({
    userId: "user-1",
    user: { mfaEnabledAt, roles: roles.map((role) => ({ role })) },
  } as never);
  return `${ACCESS_COOKIE}=${await signAccessToken("session-1")}`;
};

beforeEach(() => {
  findSession.mockReset();
  upsertHit.mockReset();
});

describe("authenticate", () => {
  it("refuses a request without a cookie or with a bad token, without touching the database", async () => {
    await request(app).get("/me").expect(401);
    await request(app).get("/me").set("Cookie", `${ACCESS_COOKIE}=nonsense`).expect(401);
    expect(findSession).not.toHaveBeenCalled();
  });

  it("refuses a valid token whose session was revoked, expired or suspended", async () => {
    const cookie = await signInAs(["learner"]);
    findSession.mockResolvedValue(null);
    await request(app).get("/me").set("Cookie", cookie).expect(401);
    expect(findSession.mock.lastCall?.[0]?.where).toMatchObject({
      id: "session-1",
      revokedAt: null,
      user: { status: "active" },
    });
  });

  it("sets the current user", async () => {
    const cookie = await signInAs(["learner", "editor"], null);
    const res = await request(app).get("/me").set("Cookie", cookie).expect(200);
    expect(res.body).toEqual({
      id: "user-1",
      sessionId: "session-1",
      roles: ["learner", "editor"],
      mfaEnabled: false,
    });
  });
});

describe("authorize", () => {
  it("refuses a role without the permission", async () => {
    await request(app)
      .get("/plans")
      .set("Cookie", await signInAs(["admin"]))
      .expect(403);
  });

  it("refuses staff who have not turned on two-step verification", async () => {
    const res = await request(app)
      .get("/plans")
      .set("Cookie", await signInAs(["super_admin"], null))
      .expect(403);
    expect(res.body.message).toMatch(/two-step/);
  });

  it("allows a role with the permission and two-step verification", async () => {
    await request(app)
      .get("/plans")
      .set("Cookie", await signInAs(["super_admin"]))
      .expect(200);
  });
});

describe("validate", () => {
  it("converts the query and drops unknown body fields", async () => {
    expect((await request(app).get("/list?page=2&x=1")).body).toEqual({ page: 2 });
    expect((await request(app).post("/item").send({ name: "ok", role: "admin" })).body).toEqual({
      name: "ok",
    });
  });

  it("names the field that is wrong", async () => {
    const res = await request(app).post("/item").send({ name: "a" }).expect(400);
    expect(res.body).toMatchObject({ status: false, data: { errors: [{ field: "name" }] } });
  });
});

describe("rateLimit", () => {
  it("allows up to the limit, then refuses with Retry-After", async () => {
    upsertHit.mockResolvedValue({ hitCount: 2 } as never);
    await request(app).get("/limited").expect(200);
    upsertHit.mockResolvedValue({ hitCount: 3 } as never);
    const res = await request(app).get("/limited").expect(429);
    expect(Number(res.headers["retry-after"])).toBeGreaterThan(0);
  });

  it("stores a hash, never the raw address", async () => {
    upsertHit.mockResolvedValue({ hitCount: 1 } as never);
    await request(app).get("/limited");
    expect(upsertHit.mock.lastCall?.[0].create.keyHash).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("errorHandler", () => {
  it("hides internal details", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await request(app).get("/crash").expect(500);
    expect(res.text).not.toContain("hunter2");
    expect(log).toHaveBeenCalledOnce();
  });

  it("answers malformed JSON with 400", async () => {
    await request(app).post("/item").type("json").send("{bad").expect(400);
  });
});

describe("app", () => {
  it("reports health and answers unknown routes with 404", async () => {
    await request(realApp).get("/api/health").expect(200);
    const res = await request(realApp).get("/api/nope").expect(404);
    expect(res.body).toEqual({ status: false, data: null, message: "Route not found" });
  });

  it("requires sign-in for everything under /api/admin", async () => {
    await request(realApp).get("/api/admin/anything").expect(401);
  });

  it("refuses writes from another website", async () => {
    await request(realApp).post("/api/nope").set("Origin", "https://evil.example").expect(403);
    await request(realApp).post("/api/nope").set("Origin", "http://localhost:3000").expect(404);
  });
});
