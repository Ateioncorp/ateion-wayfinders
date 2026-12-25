import type { LinkStatus } from "@/generated/prisma/client.js";
import { prisma } from "@/lib/prisma.js";

export interface LinkCheckResult {
  linkStatus: LinkStatus;
  httpStatus: number | null;
}

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

/**
 * Checks one external link. 2xx is ok, 3xx is a redirect to review, 4xx/5xx or a network
 * failure is broken. Some servers refuse HEAD, so those are retried with GET.
 */
export const checkLink = async (
  url: string,
  fetchImpl: FetchLike = fetch,
  timeoutMs = 8000,
): Promise<LinkCheckResult> => {
  try {
    const init = (method: string): RequestInit => ({
      method,
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "user-agent": "ATEION-Wayfinders-LinkCheck/1.0" },
    });
    let response = await fetchImpl(url, init("HEAD"));
    if (response.status === 405 || response.status === 501) {
      response = await fetchImpl(url, init("GET"));
    }
    const httpStatus = response.status;
    if (httpStatus >= 200 && httpStatus < 300) {
      return { linkStatus: "ok", httpStatus };
    }
    if (httpStatus >= 300 && httpStatus < 400) {
      return { linkStatus: "redirected", httpStatus };
    }
    return { linkStatus: "broken", httpStatus };
  } catch {
    return { linkStatus: "broken", httpStatus: null };
  }
};

export interface LinkHealthStats {
  checked: number;
  ok: number;
  redirected: number;
  broken: number;
}

/**
 * Checks every published resource's external link and records the result.
 * A live resource keeps its published state even when its link breaks; the report queue and
 * the admin list show it for a human to fix or take down.
 */
export const runLinkHealth = async ({
  now = new Date(),
  check = checkLink,
}: {
  now?: Date;
  check?: (url: string) => Promise<LinkCheckResult>;
} = {}): Promise<LinkHealthStats> => {
  const rows = await prisma.resource.findMany({
    where: { workflowStatus: "published", externalUrl: { not: "" } },
    select: { id: true, externalUrl: true, linkFailCount: true },
    orderBy: { id: "asc" },
  });
  const stats: LinkHealthStats = { checked: 0, ok: 0, redirected: 0, broken: 0 };
  for (const row of rows) {
    const result = await check(row.externalUrl);
    stats.checked++;
    if (result.linkStatus === "broken") {
      stats.broken++;
      await prisma.resource.update({
        where: { id: row.id },
        data: {
          linkStatus: "broken",
          linkCheckedAt: now,
          linkFailCount: row.linkFailCount + 1,
        },
      });
    } else {
      if (result.linkStatus === "redirected") stats.redirected++;
      else stats.ok++;
      await prisma.resource.update({
        where: { id: row.id },
        data: { linkStatus: result.linkStatus, linkCheckedAt: now, linkFailCount: 0 },
      });
    }
  }
  return stats;
};
