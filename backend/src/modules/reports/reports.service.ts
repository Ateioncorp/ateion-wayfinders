import type { Prisma } from "@/generated/prisma/client.js";
import { recordAudit } from "@/lib/audit.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { paginated, toSkipTake } from "@/utils/pagination.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import type { CreateReportBody, ListReportsQuery, UpdateReportBody } from "./reports.validators.js";

/** Takes "/resources/some-title", a full link, or just "some-title". */
export const slugFromPage = (page: string) =>
  page.split(/[?#]/)[0]!.replace(/\/+$/, "").split("/").at(-1)!.toLowerCase();

const findResource = async (slug: string) => {
  const resource = await prisma.resource.findFirst({
    where: { slug, workflowStatus: "published" },
    select: { id: true },
  });
  if (!resource) {
    throw new ApiError("We could not find that page on Wayfinders", STATUS_CODES.BAD_REQUEST);
  }
  return resource.id;
};

const reportFields = {
  id: true,
  reportType: true,
  reporterName: true,
  reporterEmail: true,
  message: true,
  status: true,
  resolvedAt: true,
  createdAt: true,
  resource: { select: { id: true, title: true, slug: true, workflowStatus: true } },
} satisfies Prisma.ReportSelect;

export const reportService = {
  async create(body: CreateReportBody): Promise<void> {
    if (body.type === "topic_request") {
      await prisma.report.create({ data: { reportType: body.type, message: body.message } });
      return;
    }
    if (body.type === "broken_link") {
      const resourceId = await findResource(body.slug);
      // One open report per resource is enough to act on.
      const open = await prisma.report.count({
        where: { resourceId, reportType: body.type, status: { in: ["open", "in_progress"] } },
      });
      if (open === 0) {
        const message = body.message || "The link does not work.";
        await prisma.report.create({ data: { reportType: body.type, resourceId, message } });
      }
      return;
    }
    await prisma.report.create({
      data: {
        reportType: body.type,
        resourceId: await findResource(slugFromPage(body.page)),
        reporterName: body.name,
        reporterEmail: body.email,
        message: body.message,
      },
    });
  },

  async list(query: ListReportsQuery) {
    const where = { reportType: query.type, status: query.status };
    const [rows, total] = await Promise.all([
      prisma.report.findMany({
        where,
        select: reportFields,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        ...toSkipTake(query),
      }),
      prisma.report.count({ where }),
    ]);
    return paginated(rows, total, query);
  },

  update: (id: string, { status }: UpdateReportBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const isClosed = status === "resolved" || status === "rejected";
      const report = await tx.report.update({
        where: { id },
        data: { status, handledBy: actorUserId, resolvedAt: isClosed ? new Date() : null },
        select: reportFields,
      });
      await recordAudit(tx, {
        actorUserId,
        action: "report.update",
        entityType: "report",
        entityId: id,
        metadata: { status },
      });
      return report;
    }),
};
