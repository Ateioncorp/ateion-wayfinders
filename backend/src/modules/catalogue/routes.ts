import { Router } from "express";
import { z } from "zod";
import { prisma } from "@/lib/prisma.js";
import { authorize } from "@/middlewares/authorize.js";
import { rateLimit } from "@/middlewares/rateLimit.js";
import { sendResponse } from "@/utils/response.js";
import { slugify } from "@/utils/slug.js";
import { ApiError } from "@/utils/ApiError.js";
import { visible, card, search, plans, categoryBody, publication, report } from "./service.js";

export const catalogue = Router();
catalogue.get("/", async (req, res) =>
  sendResponse(
    res,
    true,
    await search(Object.fromEntries(Object.entries(req.query).filter(([, v]) => v !== ""))),
  ),
);
catalogue.get("/categories", async (_req, res) =>
  sendResponse(
    res,
    true,
    await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  ),
);
catalogue.get("/plans", async (_req, res) =>
  sendResponse(
    res,
    true,
    await prisma.plan.findMany({
      where: plans,
      select: { id: true, name: true, pricePaise: true, currency: true },
      orderBy: { pricePaise: "asc" },
    }),
  ),
);
catalogue.post(
  "/reports",
  rateLimit({ bucket: "report", windowMs: 3600000, max: 15 }),
  async (req, res) => {
    const data = report.parse(req.body);
    if (data.resourceId)
      await prisma.resource.findFirstOrThrow({
        where: { ...visible, id: data.resourceId },
        select: { id: true },
      });
    await prisma.report.create({ data });
    sendResponse(res, true, null);
  },
);
catalogue.get("/:id", async (req, res) => {
  const row = await prisma.resource.findFirstOrThrow({
    where: { ...visible, id: z.uuid().parse(req.params.id) },
    select: {
      ...card,
      details: true,
      linkCheckedAt: true,
      externalUrl: true,
      summary: true,
      resourceCategories: { select: { categoryId: true } },
    },
  });
  const { externalUrl, summary, details, resourceCategories, ...preview } = row;
  const related = await prisma.resource.findMany({
    where: {
      ...visible,
      id: { not: row.id },
      AND: {
        resourceCategories: {
          some: { categoryId: { in: resourceCategories.map((c) => c.categoryId) } },
        },
      },
    },
    select: card,
    take: 4,
  });
  const unlocked = row.tier === "free" && row.accessType !== "ateion_premium";
  sendResponse(res, true, {
    ...preview,
    related,
    ...(unlocked && { externalUrl, summary, details }),
  });
});

export const management = Router();
management.use(authorize("resource:publish"));
management.get("/", async (_req, res) =>
  sendResponse(
    res,
    true,
    await prisma.resource.findMany({
      where: {
        tier: "free",
        accessType: { not: "ateion_premium" },
        provider: "manual",
        workflowStatus: "published",
      },
      select: {
        ...card,
        summary: true,
        externalUrl: true,
        rightsNotes: true,
        curationScore: true,
        details: true,
        resourceCategories: {
          where: { isPrimary: true },
          select: { category: { select: { slug: true } } },
        },
      },
    }),
  ),
);
management.post("/resources", async (req, res) => {
  const rows = z.array(z.unknown()).min(1).max(200).parse(req.body).map(publication);
  await prisma.$transaction(
    rows.map((data) => prisma.resource.create({ data, select: { id: true } })),
  );
  sendResponse(res, true, null);
});
const editable = (id: unknown) =>
  ({
    id: z.uuid().parse(id),
    tier: "free",
    provider: "manual",
    workflowStatus: "published",
    accessType: { not: "ateion_premium" },
  }) as const;
management.patch("/resources/:id", async (req, res) => {
  const data = publication(req.body);
  await prisma.resource.update({
    where: editable(req.params.id),
    data: {
      ...data,
      resourceCategories: { deleteMany: { isPrimary: true }, ...data.resourceCategories },
    },
  });
  sendResponse(res, true, null);
});
management.delete("/resources/:id", async (req, res) => {
  await prisma.resource.update({
    where: editable(req.params.id),
    data: { workflowStatus: "archived" },
  });
  sendResponse(res, true, null);
});
management.use(authorize("category:manage"));
management.post("/categories", async (req, res) => {
  const { id, ...data } = categoryBody.extend({ id: z.uuid().optional() }).parse(req.body);
  if (data.parentId) {
    if (id === data.parentId || (id && (await prisma.category.count({ where: { parentId: id } }))))
      throw new ApiError("Choose a top-level parent for a leaf category", 400);
    await prisma.category.findFirstOrThrow({ where: { id: data.parentId, parentId: null } });
  }
  if (id) await prisma.category.update({ where: { id }, data });
  else
    await prisma.category.create({
      data: { ...data, slug: slugify(data.name).slice(0, 140) || crypto.randomUUID() },
    });
  sendResponse(res, true, null);
});
management.delete("/categories/:id", async (req, res) => {
  await prisma.category.delete({
    where: {
      id: z.uuid().parse(req.params.id),
      resourceCategories: { none: {} },
      children: { none: {} },
    },
  });
  sendResponse(res, true, null);
});
