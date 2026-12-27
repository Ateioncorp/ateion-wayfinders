import type { Prisma } from "@/generated/prisma/client.js";
import { youtubeVideoId } from "@/utils/resourceUrl.js";

/** What every list needs. externalUrl is read only for the thumbnail: toCard never returns it. */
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
  externalUrl: true,
  thumbnailUrl: true,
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

/**
 * YouTube's picture for a video, addressed by its ID. It is worked out per request and never
 * stored. The address contains the video ID, so a Premium video must not have one.
 */
const thumbnailOf = ({ tier, externalUrl, thumbnailUrl }: CardRow): string | null => {
  if (thumbnailUrl) return thumbnailUrl;
  if (tier === "premium" || !URL.canParse(externalUrl)) return null;
  const videoId = youtubeVideoId(externalUrl);
  return videoId && `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
};

const cardOf = ({
  externalUrl: _link,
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

export const toCard = (row: CardRow) => ({ ...cardOf(row), thumbnailUrl: thumbnailOf(row) });

export type ResourceCard = ReturnType<typeof toCard>;

/** The only resources the public and the library may show. */
export const isPublic = { workflowStatus: "published" } satisfies Prisma.ResourceWhereInput;
