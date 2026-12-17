import { describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";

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
