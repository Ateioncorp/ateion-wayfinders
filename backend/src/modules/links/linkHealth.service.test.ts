import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma.js";
import { linkHealthService } from "./linkHealth.service.js";

vi.mock("@/lib/prisma.js", () => ({
  prisma: { resource: { findMany: vi.fn(), count: vi.fn() } },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("linkHealthService", () => {
  it("lists link status without personal data", async () => {
    vi.mocked(prisma.resource.findMany).mockResolvedValue([
      { id: "r1", title: "Example", slug: "example", linkStatus: "broken" },
    ] as never);
    vi.mocked(prisma.resource.count).mockResolvedValue(1);
    const page = await linkHealthService.list({ page: 1, pageSize: 20, status: "broken" });
    expect(page.totalRecords).toBe(1);
    const query = vi.mocked(prisma.resource.findMany).mock.calls[0]?.[0];
    expect(query?.where).toEqual({ linkStatus: "broken" });
    expect(query?.select).not.toHaveProperty("createdBy");
  });
});
