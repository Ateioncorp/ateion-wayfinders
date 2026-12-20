import type { Prisma } from "@/generated/prisma/client.js";
import { recordAudit } from "@/lib/audit.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { slugify } from "@/utils/slug.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import type { CreateCategoryBody, UpdateCategoryBody } from "./categories.validators.js";

const categoryFields = {
  id: true,
  name: true,
  slug: true,
  description: true,
  isLive: true,
} as const;

const inOrder = [{ sortOrder: "asc" }, { name: "asc" }] as const;

const adminFields = {
  ...categoryFields,
  parentId: true,
  sortOrder: true,
  _count: { select: { resourceCategories: true } },
} as const;

/** Two levels only: a parent must be a top-level category, and a parent cannot move under another. */
const checkParent = async (
  tx: Prisma.TransactionClient,
  parentId: string | null | undefined,
  id?: string,
) => {
  if (!parentId) return;
  const parent = await tx.category.findUnique({
    where: { id: parentId },
    select: { parentId: true },
  });
  if (!parent) throw new ApiError("That parent category does not exist", STATUS_CODES.BAD_REQUEST);
  const hasChildren = id && (await tx.category.count({ where: { parentId: id } })) > 0;
  if (parent.parentId || parentId === id || hasChildren) {
    throw new ApiError("Categories can only be two levels deep", STATUS_CODES.BAD_REQUEST);
  }
};

export const categoryService = {
  /** Top-level categories with their sub-categories, in display order. A small, admin-made list. */
  listTree: () =>
    prisma.category.findMany({
      where: { parentId: null },
      select: { ...categoryFields, children: { select: categoryFields, orderBy: [...inOrder] } },
      orderBy: [...inOrder],
    }),

  async listForAdmin() {
    const rows = await prisma.category.findMany({ select: adminFields, orderBy: [...inOrder] });
    return rows.map(({ _count, ...category }) => ({
      ...category,
      resourceCount: _count.resourceCategories,
    }));
  },

  create: (body: CreateCategoryBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      await checkParent(tx, body.parentId);
      const slug = slugify(body.name);
      if (!slug) {
        throw new ApiError(
          "Use some English letters or numbers in the name",
          STATUS_CODES.BAD_REQUEST,
        );
      }
      const category = await tx.category.create({
        data: { ...body, slug },
        select: categoryFields,
      });
      await recordAudit(tx, {
        actorUserId,
        action: "category.create",
        entityType: "category",
        entityId: category.id,
      });
      return category;
    }),

  /** The slug stays the same, so existing links keep working after a rename. */
  update: (id: string, body: UpdateCategoryBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      await checkParent(tx, body.parentId, id);
      const category = await tx.category.update({
        where: { id },
        data: body,
        select: categoryFields,
      });
      await recordAudit(tx, {
        actorUserId,
        action: "category.update",
        entityType: "category",
        entityId: id,
        metadata: { fields: Object.keys(body) },
      });
      return category;
    }),

  remove: (id: string, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const { _count } = await tx.category.findUniqueOrThrow({
        where: { id },
        select: { _count: { select: { children: true, resourceCategories: true } } },
      });
      if (_count.children || _count.resourceCategories) {
        throw new ApiError(
          "Move its sub-categories and resources first, then delete it",
          STATUS_CODES.CONFLICT,
        );
      }
      await tx.category.delete({ where: { id } });
      await recordAudit(tx, {
        actorUserId,
        action: "category.delete",
        entityType: "category",
        entityId: id,
      });
    }),
};
