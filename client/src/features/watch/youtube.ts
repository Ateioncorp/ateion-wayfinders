const ID = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"]);

/**
 * The 11-character video ID in a YouTube link, or null for anything else (a playlist, a channel,
 * another site). The ID is an identifier, so reading it needs no YouTube data and no API key.
 */
export const youtubeVideoId = (link: string | null | undefined): string | null => {
  if (!link || !URL.canParse(link)) return null;
  const url = new URL(link);
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split("/").filter(Boolean);
  let candidate: string | undefined;
  if (host === "youtu.be") candidate = parts[0];
  else if (HOSTS.has(host)) {
    if (parts[0] === "watch") candidate = url.searchParams.get("v") ?? undefined;
    else if (["embed", "shorts", "live", "v"].includes(parts[0] ?? "")) candidate = parts[1];
  }
  return candidate && ID.test(candidate) ? candidate : null;
};

/** "1:05" or "1:02:03" for a number of seconds. */
export const clock = (seconds: number) => {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
};
