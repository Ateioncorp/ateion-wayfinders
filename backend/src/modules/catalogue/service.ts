import { z } from "zod";
import {
  AccessType,
  DifficultyLevel,
  ResourceFormat,
  type Prisma,
} from "@/generated/prisma/client.js";
import { prisma } from "@/lib/prisma.js";
import { slugify } from "@/utils/slug.js";

export const visible = {
  workflowStatus: "published",
  rightsStatus: "cleared",
  resourceCategories: {
    some: { category: { isLive: true, OR: [{ parentId: null }, { parent: { isLive: true } }] } },
  },
} satisfies Prisma.ResourceWhereInput;
export const card = {
  id: true,
  title: true,
  format: true,
  difficulty: true,
  sourceName: true,
  language: true,
  tier: true,
  accessType: true,
} as const;
export const plans = { isActive: true, isPublic: true, pricePaise: { gt: 0 } };
const text = z.string().trim().min(1);
export const filters = z.object({
  q: text.max(120).optional(),
  category: text.max(140).optional(),
  language: text.max(8).optional(),
  sourceName: text.max(160).optional(),
  format: z.union([z.enum(ResourceFormat), z.literal("books")]).optional(),
  difficulty: z.enum(DifficultyLevel).optional(),
  minutes: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  picked: z.literal("yes").optional(),
});
export async function search(input: unknown) {
  const { q, category, minutes, page, picked, format, ...rest } = filters.parse(input);
  const matches = q
    ? await prisma.$queryRaw<{ id: string }[]>`
 WITH terms AS (SELECT ${q}::text AS word UNION SELECT synonym FROM search_synonyms WHERE lower(term)=lower(${q}) UNION SELECT term FROM search_synonyms WHERE lower(synonym)=lower(${q}))
 SELECT DISTINCT id FROM resources,terms WHERE workflow_status='published' AND rights_status='cleared' AND
 (title %> word OR to_tsvector('english',title) @@ plainto_tsquery('english',word)
 OR (tier='free' AND access_type!='ateion_premium' AND search_vector @@ plainto_tsquery('english',word)))`
    : undefined;
  return prisma.resource.findMany({
    where: {
      ...visible,
      ...rest,
      format: format === "books" ? { in: ["book", "audiobook"] } : format,
      ...(matches && { id: { in: matches.map((m) => m.id) } }),
      ...(category && {
        AND: {
          resourceCategories: {
            some: {
              category: { isLive: true, OR: [{ slug: category }, { parent: { slug: category } }] },
            },
          },
        },
      }),
      ...(minutes && { details: { path: ["minutes"], lte: minutes } }),
      ...(picked && { curationScore: { not: null } }),
    },
    orderBy: picked
      ? [{ curationScore: "desc" }, { id: "asc" }]
      : [{ publishedAt: "desc" }, { id: "asc" }],
    select: card,
    take: 21,
    skip: (page - 1) * 20,
  });
}
export const categoryBody = z.object({
  name: text.max(120),
  parentId: z.uuid().nullable().default(null),
  isLive: z.boolean().default(true),
});
const resourceBody = z.object({
  title: text.max(210),
  summary: text.max(4000),
  format: z.enum(ResourceFormat),
  difficulty: z.enum(DifficultyLevel).default("all_levels"),
  externalUrl: z.url({ protocol: /^https?$/ }),
  sourceName: text.max(160),
  language: text.max(8).default("en"),
  accessType: z.enum(AccessType).exclude(["ateion_premium"]).default("open"),
  category: text.max(140),
  minutes: z.coerce.number().int().positive().optional(),
  prerequisites: text.max(500).optional(),
  rightsNotes: text.max(1000),
  cleared: z.literal(true).transform(() => "cleared" as const),
  handpicked: z.boolean().default(false),
});
export function publication(input: unknown) {
  const { category, minutes, prerequisites, handpicked, cleared, ...data } =
    resourceBody.parse(input);
  return {
    ...data,
    slug: slugify(data.title).slice(0, 215) || crypto.randomUUID(),
    details: { minutes: minutes ?? null, prerequisites: prerequisites ?? null },
    rightsStatus: cleared,
    workflowStatus: "published" as const,
    publishedAt: new Date(),
    curationScore: handpicked ? 1 : null,
    resourceCategories: { create: { category: { connect: { slug: category } }, isPrimary: true } },
  };
}
export const report = z
  .object({
    reportType: z.enum(["takedown", "topic_request", "broken_link"]),
    resourceId: z.uuid().optional(),
    reporterEmail: z.email().max(254).optional(),
    message: text.max(3000),
  })
  .refine((r) => r.reportType !== "broken_link" || !!r.resourceId)
  .refine((r) => r.reportType !== "takedown" || !!r.reporterEmail);
