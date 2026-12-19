import { prisma } from "@/lib/prisma.js";

const categoryFields = {
  id: true,
  name: true,
  slug: true,
  description: true,
  isLive: true,
} as const;

const inOrder = [{ sortOrder: "asc" }, { name: "asc" }] as const;

export const categoryService = {
  /** Top-level categories with their sub-categories, in display order. A small, admin-made list. */
  listTree: () =>
    prisma.category.findMany({
      where: { parentId: null },
      select: { ...categoryFields, children: { select: categoryFields, orderBy: [...inOrder] } },
      orderBy: [...inOrder],
    }),
};
