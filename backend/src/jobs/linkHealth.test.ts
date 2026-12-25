import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma.js";
import { checkLink, runLinkHealth } from "./linkHealth.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: {
    resource: { findMany: vi.fn(), update: vi.fn() },
  },
}));

const response = (status: number) => ({ status }) as Response;

beforeEach(() => {
  vi.clearAllMocks();
});

describe("checkLink", () => {
  it("treats 2xx as ok, 3xx as redirected and 4xx as broken", async () => {
    await expect(checkLink("https://a.test", async () => response(200))).resolves.toEqual({
      linkStatus: "ok",
      httpStatus: 200,
    });
    await expect(checkLink("https://a.test", async () => response(301))).resolves.toEqual({
      linkStatus: "redirected",
      httpStatus: 301,
    });
    await expect(checkLink("https://a.test", async () => response(404))).resolves.toEqual({
      linkStatus: "broken",
      httpStatus: 404,
    });
  });

  it("retries a refused HEAD request with GET", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response(405))
      .mockResolvedValueOnce(response(204));
    await expect(checkLink("https://a.test", fetchMock)).resolves.toEqual({
      linkStatus: "ok",
      httpStatus: 204,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({ method: "GET" });
  });

  it("treats a network failure as broken without throwing", async () => {
    await expect(
      checkLink("https://a.test", async () => {
        throw new Error("offline");
      }),
    ).resolves.toEqual({ linkStatus: "broken", httpStatus: null });
  });
});

describe("runLinkHealth", () => {
  it("records results and resets or increments the failure count", async () => {
    vi.mocked(prisma.resource.findMany).mockResolvedValue([
      { id: "r1", externalUrl: "https://ok.test", linkFailCount: 0 },
      { id: "r2", externalUrl: "https://bad.test", linkFailCount: 2 },
    ] as never);
    const now = new Date("2027-01-01T00:00:00Z");
    const stats = await runLinkHealth({
      now,
      check: async (url) =>
        url.includes("ok")
          ? { linkStatus: "ok", httpStatus: 200 }
          : { linkStatus: "broken", httpStatus: 404 },
    });
    expect(stats).toEqual({ checked: 2, ok: 1, redirected: 0, broken: 1 });
    expect(prisma.resource.update).toHaveBeenCalledWith({
      where: { id: "r1" },
      data: { linkStatus: "ok", linkCheckedAt: now, linkFailCount: 0 },
    });
    expect(prisma.resource.update).toHaveBeenCalledWith({
      where: { id: "r2" },
      data: { linkStatus: "broken", linkCheckedAt: now, linkFailCount: 3 },
    });
    expect(vi.mocked(prisma.resource.findMany).mock.calls[0]?.[0]?.where).toEqual({
      workflowStatus: "published",
      externalUrl: { not: "" },
    });
  });
});
