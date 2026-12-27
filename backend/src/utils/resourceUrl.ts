import { z } from "zod";
import { isInternalHostName } from "./publicHost.js";

const TRACKING = /^(utm_|fbclid$|gclid$|mc_)/;

/** A web link without tracking parameters, so the same page is not added twice. */
export const webUrl = z
  .string()
  .trim()
  .max(2000)
  .pipe(z.url({ protocol: /^https?$/, error: "Enter a full link that starts with https://" }))
  .refine(
    (value) => !URL.canParse(value) || !isInternalHostName(new URL(value).hostname),
    "Enter a link to a public website",
  )
  .transform((value) => {
    const url = new URL(value);
    for (const name of [...url.searchParams.keys()]) {
      if (TRACKING.test(name)) url.searchParams.delete(name);
    }
    return url.toString();
  });

/** The video ID of a YouTube link, or null. The ID is all we may store permanently. */
export const youtubeVideoId = (link: string): string | null => {
  const url = new URL(link);
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const id =
    host === "youtu.be"
      ? url.pathname.slice(1)
      : host === "youtube.com"
        ? (url.searchParams.get("v") ?? /^\/(?:shorts|embed|live)\/([^/]+)/.exec(url.pathname)?.[1])
        : undefined;
  return id && /^[\w-]{11}$/.test(id) ? id : null;
};
