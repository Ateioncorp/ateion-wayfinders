import type { Prisma } from "@/generated/prisma/client.js";

/** What every list of resources shows. The link is left out: it belongs to the resource page. */
export const cardSelect = {
  id: true,
  slug: true,
  title: true,
  summary: true,
  format: true,
  difficulty: true,
  language: true,
  sourceName: true,
  accessType: true,
  tier: true,
  details: true,
  resourceCategories: {
    select: { isPrimary: true, category: { select: { id: true, name: true, slug: true } } },
    orderBy: { isPrimary: "desc" },
  },
  resourceCreators: {
    select: { creator: { select: { name: true } } },
    orderBy: { position: "asc" },
  },
  resourceQualityLabels: {
    where: { label: { isActive: true } },
    select: { label: { select: { name: true, slug: true } } },
    orderBy: { label: { name: "asc" } },
  },
} satisfies Prisma.ResourceSelect;

type CardRow = Prisma.ResourceGetPayload<{ select: typeof cardSelect }>;

export interface ResourceDetails {
  durationMinutes?: number;
  prerequisites?: string[];
}
/** `details` is written only by resourceAdminService, in this shape. */
export const readDetails = (details: unknown) => (details ?? {}) as ResourceDetails;

export const toCard = ({
  details,
  resourceCategories,
  resourceCreators,
  resourceQualityLabels,
  ...row
}: CardRow) => ({
  ...row,
  durationMinutes: readDetails(details).durationMinutes ?? null,
  category: resourceCategories[0]?.category ?? null,
  creators: resourceCreators.map(({ creator }) => creator.name),
  qualityLabels: resourceQualityLabels.map(({ label }) => label.name),
  qualityLabelSlugs: resourceQualityLabels.map(({ label }) => label.slug),
});

export type ResourceCard = ReturnType<typeof toCard>;

/** The only resources the public and the library may show. */
export const isPublic = { workflowStatus: "published" } satisfies Prisma.ResourceWhereInput;
