import type { ResourceCard, ResourceDetail } from "@/features/resources/types";

const LIMIT = 12;
const isVideo = ({ format, thumbnailUrl }: ResourceCard) =>
  format === "video" || format === "documentary" || Boolean(thumbnailUrl);

/** Videos on the same subject first, then the newest videos. Never this one, never twice. */
export const upNext = (current: ResourceDetail, newest: ResourceCard[]): ResourceCard[] => {
  const seen = new Set([current.id]);
  return [...current.related, ...newest]
    .filter((item) => {
      if (seen.has(item.id) || !isVideo(item)) return false;
      seen.add(item.id);
      return true;
    })
    .slice(0, LIMIT);
};
