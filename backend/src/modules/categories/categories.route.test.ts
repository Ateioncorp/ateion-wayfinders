import request from "supertest";
import { expect, it, vi } from "vitest";
import { app } from "@/app.js";
import { prisma } from "@/lib/prisma.js";

vi.mock("@/lib/prisma.js", () => ({ prisma: { category: { findMany: vi.fn() } } }));

it("lists top-level categories to guests, with their sub-categories", async () => {
  const tree = [{ id: "1", name: "Science", slug: "science", children: [] }];
  const findMany = vi.mocked(prisma.category.findMany).mockResolvedValue(tree as never);

  const res = await request(app).get("/api/categories").expect(200);
  expect(res.body).toEqual({ status: true, data: tree, message: "Categories" });
  expect(findMany.mock.calls[0]?.[0]?.where).toEqual({ parentId: null });
});
