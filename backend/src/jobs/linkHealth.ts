import type { LinkStatus } from "@/generated/prisma/client.js";
import { lookup } from "node:dns/promises";
import { prisma } from "@/lib/prisma.js";
import { isInternalHostName, isPrivateAddress } from "@/utils/publicHost.js";

export interface LinkCheckResult {
  linkStatus: LinkStatus;
  httpStatus: number | null;
}

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;
type Resolve = (hostname: string) => Promise<string[]>;

const resolveAll: Resolve = async (hostname) =>
  (await lookup(hostname, { all: true, verbatim: true })).map(({ address }) => address);

/**
 * An editor types these links, so the server must not be used to call its own network. A link is
 * refused when its address, or any address its name resolves to, is not public.
 */
export const isPublicLink = async (
  url: string,
  resolve: Resolve = resolveAll,
): Promise<boolean> => {
  const { protocol, hostname } = new URL(url);
  if (protocol !== "https:" && protocol !== "http:") return false;
  if (isInternalHostName(hostname)) return false;
  const addresses = await resolve(hostname.replace(/^\[|\]$/g, ""));
  return addresses.length > 0 && addresses.every((address) => !isPrivateAddress(address));
};

/**
 * Checks one external link. 2xx is ok, 3xx is a redirect to review, 4xx/5xx or a network
 * failure is broken. Some servers refuse HEAD, so those are retried with GET.
 */
export const checkLink = async (
  url: string,
  fetchImpl: FetchLike = fetch,
  timeoutMs = 8000,
  resolve: Resolve = resolveAll,
): Promise<LinkCheckResult> => {
  try {
    // Redirects are not followed (see below), so only this one address is ever called.
    if (!(await isPublicLink(url, resolve))) return { linkStatus: "broken", httpStatus: null };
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

const CONCURRENCY = 5;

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
  // A few at a time: one slow site must not hold up the whole list.
  for (let start = 0; start < rows.length; start += CONCURRENCY) {
    await Promise.all(
      rows.slice(start, start + CONCURRENCY).map(async (row) => {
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
      }),
    );
  }
  return stats;
};
