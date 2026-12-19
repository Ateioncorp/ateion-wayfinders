import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";
import { sessionHint } from "./sessionHint";

const mockFetch = (status: number, body: unknown) => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

describe("apiClient", () => {
  it("returns the data and leaves empty filters out of the URL", async () => {
    const fetchMock = mockFetch(200, { status: true, data: ["a"], message: "" });
    const data = await apiClient.get("/tags", { query: { page: 2, search: "", level: undefined } });
    expect(data).toEqual(["a"]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/tags?page=2");
  });

  it("turns an API error into a message, status and field errors", async () => {
    const errors = [{ field: "name", message: "Too short" }];
    mockFetch(400, { status: false, data: { errors }, message: "Please check your input" });
    await expect(apiClient.post("/tags", { name: "a" })).rejects.toMatchObject({
      message: "Please check your input",
      status: 400,
      fieldErrors: errors,
    });
  });

  it("gives a friendly message when the reply is not JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>", { status: 502 })));
    await expect(apiClient.get("/tags")).rejects.toMatchObject({
      message: "Something went wrong. Please try again.",
      status: 502,
    });
  });

  it("reports a lost connection as status 0", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(apiClient.get("/tags")).rejects.toMatchObject({ status: 0 });
  });
});

describe("session renewal", () => {
  const reply = (status: number, data: unknown = null) =>
    new Response(JSON.stringify({ status: status < 400, data, message: "m" }), { status });

  /** A server whose access cookie has expired; /auth/refresh answers with `refreshStatus`. */
  const expiredSession = (refreshStatus: number) => {
    let renewed = false;
    const fetchMock = vi.fn(async (url: string) => {
      if (url === "/api/auth/refresh") {
        renewed = refreshStatus === 200;
        return reply(refreshStatus);
      }
      return renewed ? reply(200, "ok") : reply(401);
    });
    vi.stubGlobal("fetch", fetchMock);
    const refreshes = () => fetchMock.mock.calls.filter(([url]) => url === "/api/auth/refresh");
    return { fetchMock, refreshes };
  };

  beforeEach(() => sessionHint.set());

  it("renews once for requests made together, then repeats them", async () => {
    const { refreshes } = expiredSession(200);
    await expect(Promise.all([apiClient.get("/a"), apiClient.get("/b")])).resolves.toEqual([
      "ok",
      "ok",
    ]);
    expect(refreshes()).toHaveLength(1);
  });

  it("forgets the sign-in when the session is over", async () => {
    expiredSession(401);
    await expect(apiClient.get("/auth/me")).rejects.toMatchObject({ status: 401 });
    expect(sessionHint.get()).toBe(false);
  });

  it("never repeats a sign-in or a code, where 401 means it was wrong", async () => {
    const { fetchMock } = expiredSession(200);
    await expect(apiClient.post("/auth/login", {})).rejects.toMatchObject({ status: 401 });
    await expect(apiClient.post("/auth/mfa/enable", {})).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not try for guests", async () => {
    sessionHint.clear();
    const { refreshes } = expiredSession(200);
    await expect(apiClient.get("/a")).rejects.toMatchObject({ status: 401 });
    expect(refreshes()).toHaveLength(0);
  });
});
