import type { PlatformRole } from "@/generated/prisma/client.js";
import { hasPermission } from "@/config/permissions.js";
import { recordAudit } from "@/lib/audit.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { paginated, toSkipTake } from "@/utils/pagination.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import type {
  CreateCommentBody,
  ListCommentsQuery,
  ReportCommentBody,
} from "./comments.validators.js";

const MAX_REPLIES_SHOWN = 50;

const notFound = (what: string) =>
  new ApiError(`We could not find that ${what}`, STATUS_CODES.NOT_FOUND);

/** Comments are open only on published free resources, so nothing about a Premium item leaks. */
const findOpenResource = async (slug: string) => {
  const resource = await prisma.resource.findFirst({
    where: { slug, workflowStatus: "published", tier: "free" },
    select: { id: true },
  });
  if (!resource) throw notFound("page");
  return resource.id;
};

const author = { select: { displayName: true } };

interface CommentRow {
  id: string;
  body: string;
  createdAt: Date;
  userId: string;
  user: { displayName: string };
}

/** The author's id never leaves the server: the browser only learns whether a comment is its own. */
const toComment = (row: CommentRow, viewerId?: string) => ({
  id: row.id,
  body: row.body,
  createdAt: row.createdAt,
  authorName: row.user.displayName,
  isMine: row.userId === viewerId,
});

const visible = { hiddenAt: null };

export const commentService = {
  async list(slug: string, query: ListCommentsQuery, viewerId?: string) {
    const resourceId = await findOpenResource(slug);
    const where = { resourceId, parentId: null, ...visible };
    const [rows, total, all] = await Promise.all([
      prisma.resourceComment.findMany({
        where,
        select: {
          id: true,
          body: true,
          createdAt: true,
          userId: true,
          user: author,
          replies: {
            where: visible,
            orderBy: { createdAt: "asc" },
            take: MAX_REPLIES_SHOWN,
            select: { id: true, body: true, createdAt: true, userId: true, user: author },
          },
        },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        ...toSkipTake(query),
      }),
      prisma.resourceComment.count({ where }),
      prisma.resourceComment.count({ where: { resourceId, ...visible } }),
    ]);
    const items = rows.map(({ replies, ...row }) => ({
      ...toComment(row, viewerId),
      replies: replies.map((reply) => toComment(reply, viewerId)),
    }));
    return { ...paginated(items, total, query), totalComments: all };
  },

  async create(slug: string, userId: string, { body, parentId }: CreateCommentBody) {
    const resourceId = await findOpenResource(slug);
    let threadId: string | null = null;
    if (parentId) {
      const parent = await prisma.resourceComment.findFirst({
        where: { id: parentId, resourceId, ...visible },
        select: { id: true, parentId: true },
      });
      if (!parent) throw notFound("comment");
      // A reply to a reply goes under the first comment, so threads stay one level deep.
      threadId = parent.parentId ?? parent.id;
    }
    const row = await prisma.resourceComment.create({
      data: { resourceId, userId, parentId: threadId, body },
      select: { id: true, body: true, createdAt: true, userId: true, user: author },
    });
    return toComment(row, userId);
  },

  /** The author deletes their own comment; staff with report:manage hide anyone's, and it is audited. */
  async remove(id: string, actor: { id: string; roles: readonly PlatformRole[] }) {
    const comment = await prisma.resourceComment.findUnique({
      where: { id },
      select: { userId: true, hiddenAt: true },
    });
    if (!comment) throw notFound("comment");
    if (comment.userId === actor.id) {
      await prisma.resourceComment.delete({ where: { id } });
      return;
    }
    if (!hasPermission(actor.roles, "report:manage")) {
      throw new ApiError("You can only remove your own comments", STATUS_CODES.FORBIDDEN);
    }
    if (comment.hiddenAt) return;
    await prisma.$transaction(async (tx) => {
      await tx.resourceComment.update({
        where: { id },
        data: { hiddenAt: new Date(), hiddenBy: actor.id },
      });
      await recordAudit(tx, {
        actorUserId: actor.id,
        action: "comment.hide",
        entityType: "resource_comment",
        entityId: id,
      });
    });
  },

  /** Goes into the same queue as other reports. One open report per person per comment. */
  async report(id: string, userId: string, { reason }: ReportCommentBody) {
    const comment = await prisma.resourceComment.findFirst({
      where: { id, ...visible },
      select: { body: true, resourceId: true },
    });
    if (!comment) throw notFound("comment");
    const open = await prisma.report.count({
      where: {
        commentId: id,
        reporterUserId: userId,
        status: { in: ["open", "in_progress"] },
      },
    });
    if (open > 0) return;
    const quote = comment.body.length > 200 ? `${comment.body.slice(0, 200)}...` : comment.body;
    await prisma.report.create({
      data: {
        reportType: "comment",
        resourceId: comment.resourceId,
        commentId: id,
        reporterUserId: userId,
        message: `Comment: "${quote}"${reason ? `\nWhy: ${reason}` : ""}`,
      },
    });
  },
};
