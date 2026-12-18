import request from "supertest";
import { beforeAll, afterAll, it, describe, vi, expect } from "vitest";
import { app } from "@/app.js";
import { prisma } from "@/lib/prisma.js";
import { integrationEnabled, resetDatabase, registerAndVerify, signIn } from "./helpers.js";
vi.mock("@/lib/mailer.js", async () => (await import("./helpers.js")).mailerMock);
describe.runIf(integrationEnabled)("Phase one", () => {
  const slug = crypto.randomUUID();
  const entry = {
    title: "Botanical drawing " + slug,
    externalUrl: "https://example.test/" + slug,
    category: slug,
    format: "article",
    summary: "Learn watercolour",
    sourceName: "Test",
    rightsNotes: "Link only",
    cleared: true,
    minutes: 20,
  };
  beforeAll(resetDatabase);
  afterAll(async () => {
    await prisma.resource.deleteMany({ where: { externalUrl: entry.externalUrl } });
    await prisma.category.deleteMany({ where: { slug } });
    await prisma.waitlistEntry.deleteMany({ where: { plan: { code: slug } } });
    await prisma.plan.deleteMany({ where: { code: slug } });
  });
  it("requires staff MFA and rights, searches, isolates collections and locks premium", async () => {
    const email = await registerAndVerify(),
      agent = await signIn(email);
    const path = "/api/admin/catalogue/resources";
    await request(app).post(path).send([entry]).expect(401);
    await agent.post(path).send([entry]).expect(403);
    await prisma.user.update({ where: { email }, data: { roles: { create: { role: "admin" } } } });
    await agent.post(path).send([entry]).expect(403);
    await prisma.user.update({ where: { email }, data: { mfaEnabledAt: new Date() } });
    await agent.post("/api/admin/catalogue/categories").send({ name: slug }).expect(200);
    await agent
      .post(path)
      .send([entry, { ...entry, cleared: false }])
      .expect(400);
    await agent.post(path).send([entry]).expect(200);
    for (const q of ["watercolour", "botanial"]) {
      const response = await agent
        .get("/api/catalogue")
        .query({ q, category: slug, minutes: 25 })
        .expect(200);
      expect(response.body.data).toHaveLength(1);
    }
    const { id } = await prisma.resource.findUniqueOrThrow({
      where: { externalUrl: entry.externalUrl },
    });
    await agent.post("/api/library/collections").send({ title: "Mine" }).expect(200);
    const collectionId = (await agent.get("/api/library")).body.data.collections[0].id;
    const other = await signIn(await registerAndVerify());
    const data = { resourceId: id, collectionId, action: "add" };
    await other.post("/api/library/items").send(data).expect(404);
    await agent.post("/api/library/items").send(data).expect(200);
    await agent.post("/api/library/items").send({ resourceId: id, action: "save" }).expect(200);
    await agent.post("/api/library/items").send({ resourceId: id, action: "view" }).expect(200);
    await prisma.resource.update({ where: { id }, data: { tier: "premium" } });
    for (const url of ["/api/catalogue/" + id, "/api/library", "/api/admin/catalogue"]) {
      const response = await agent.get(url).expect(200);
      expect(response.text).not.toContain(entry.externalUrl);
      expect(response.text).not.toContain(entry.summary);
    }
    await agent
      .patch(path + "/" + id)
      .send(entry)
      .expect(404);
  }, 20000);
  it("requires adult consent and a public paid plan and allows leaving", async () => {
    const agent = await signIn(await registerAndVerify());
    const { id: planId } = await prisma.plan.create({
      data: { code: slug, name: "Test", pricePaise: 100, isPublic: false },
    });
    const path = "/api/library/waitlist";
    await agent.post(path).send({ planId }).expect(400);
    await agent.post(path).send({ planId, adultDeclared: true }).expect(404);
    await prisma.plan.update({ where: { id: planId }, data: { isPublic: true } });
    await agent.post(path).send({ planId, adultDeclared: true }).expect(200);
    await agent.delete(path).expect(200);
    expect(await prisma.waitlistEntry.count({ where: { planId } })).toBe(0);
  });
});
