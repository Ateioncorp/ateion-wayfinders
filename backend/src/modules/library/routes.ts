import { Router } from "express";
import { z } from "zod";
import { prisma } from "@/lib/prisma.js";
import { currentUser } from "@/middlewares/authenticate.js";
import { sendResponse } from "@/utils/response.js";
import { card, visible, plans } from "../catalogue/service.js";

export const library = Router();
const personal = (ownerUserId: string) =>
  ({ ownerUserId, institutionId: null, collectionType: "personal" }) as const;
const item = { resource: { select: card } };
library.get("/", async (req, res) => {
  const userId = currentUser(req).id;
  const [items, collections, waitlist] = await Promise.all([
    prisma.userResource.findMany({
      where: {
        userId,
        resource: visible,
        OR: [{ isSaved: true }, { lastViewedAt: { not: null } }],
      },
      select: { ...item, isSaved: true, lastViewedAt: true },
      orderBy: { lastViewedAt: { sort: "desc", nulls: "last" } },
    }),
    prisma.collection.findMany({
      where: personal(userId),
      select: {
        id: true,
        title: true,
        collectionItems: { where: { resource: visible }, select: item },
      },
    }),
    prisma.waitlistEntry.findFirst({ where: { userId }, select: { planId: true } }),
  ]);
  sendResponse(res, true, { items, collections, waitlist });
});
library.post("/items", async (req, res) => {
  const userId = currentUser(req).id;
  const { resourceId, action, collectionId } = z
    .object({
      resourceId: z.uuid(),
      action: z.enum(["save", "unsave", "view", "add", "remove"]),
      collectionId: z.uuid().optional(),
    })
    .parse(req.body);
  await prisma.resource.findFirstOrThrow({
    where: { ...visible, id: resourceId },
    select: { id: true },
  });
  if (action === "add" || action === "remove") {
    const id = z.uuid().parse(collectionId);
    await prisma.collection.update({
      where: { id, ...personal(userId) },
      data: {
        collectionItems:
          action === "add" ? { create: { resourceId } } : { deleteMany: { resourceId } },
      },
    });
  } else {
    const update =
      action === "view"
        ? { lastViewedAt: new Date() }
        : { isSaved: action === "save", savedAt: action === "save" ? new Date() : null };
    await prisma.userResource.upsert({
      where: { userId_resourceId: { userId, resourceId } },
      update,
      create: { userId, resourceId, ...update },
    });
  }
  sendResponse(res, true, null);
});
library.post("/collections", async (req, res) => {
  const { title, id } = z
    .object({ title: z.string().trim().min(1).max(200), id: z.uuid().optional() })
    .parse(req.body);
  const owner = personal(currentUser(req).id);
  if (id) await prisma.collection.update({ where: { id, ...owner }, data: { title } });
  else await prisma.collection.create({ data: { ...owner, title } });
  sendResponse(res, true, null);
});
library.delete("/collections/:id", async (req, res) => {
  await prisma.collection.delete({
    where: { id: z.uuid().parse(req.params.id), ...personal(currentUser(req).id) },
  });
  sendResponse(res, true, null);
});
library.post("/waitlist", async (req, res) => {
  const userId = currentUser(req).id;
  const { planId } = z.object({ planId: z.uuid(), adultDeclared: z.literal(true) }).parse(req.body);
  const { email } = await prisma.user.findFirstOrThrow({
    where: { id: userId, adultDeclaredAt: { not: null }, emailVerifiedAt: { not: null } },
    select: { email: true },
  });
  await prisma.plan.findFirstOrThrow({ where: { id: planId, ...plans }, select: { id: true } });
  await prisma.waitlistEntry.create({
    data: { userId, email, planId, adultDeclaredAt: new Date() },
  });
  sendResponse(res, true, null);
});
library.delete("/waitlist", async (req, res) => {
  await prisma.waitlistEntry.deleteMany({ where: { userId: currentUser(req).id } });
  sendResponse(res, true, null);
});
library.post("/requests", async (req, res) => {
  const actorUserId = currentUser(req).id;
  const { action } = z
    .object({ action: z.enum(["account.deletion_requested", "account.data_requested"]) })
    .parse(req.body);
  await prisma.auditLog.create({
    data: { actorUserId, entityType: "user", entityId: actorUserId, action },
  });
  sendResponse(res, true, null);
});
