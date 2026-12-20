import { recordAudit } from "@/lib/audit.js";
import { prisma } from "@/lib/prisma.js";
import { ApiError } from "@/utils/ApiError.js";
import { parseCsv } from "@/utils/csv.js";
import { slugify } from "@/utils/slug.js";
import { STATUS_CODES } from "@/utils/statusCodes.js";
import { createResource } from "./resources.admin.service.js";
import { createResourceBody, type CreateResourceBody } from "./resources.validators.js";

export const MAX_IMPORT_ROWS = 300;
export const IMPORT_COLUMNS = [
  "title", "url", "format", "category", "summary", "difficulty", "language", "source", "creators",
  "tags", "access", "duration_minutes", "licence", "prerequisites",
] as const; // prettier-ignore
const REQUIRED = ["title", "url", "format", "category"] as const;

export interface ImportRow {
  line: number;
  title: string;
  errors: string[];
}

const list = (value: string | undefined) =>
  (value ?? "").split(";").map((part) => part.trim()).filter(Boolean); // prettier-ignore
const choice = (value: string | undefined) =>
  value ? value.toLowerCase().replace(/[\s-]+/g, "_") : undefined;

/** Reads and checks every row. Nothing is written. */
const check = async (csv: string) => {
  const { columns, rows, isBroken } = parseCsv(csv);
  const bad = (message: string) => new ApiError(message, STATUS_CODES.BAD_REQUEST);
  if (isBroken) throw bad("A quotation mark in the file is never closed");
  const missing = REQUIRED.filter((name) => !columns.includes(name));
  if (missing.length > 0) throw bad(`The file needs these columns: ${missing.join(", ")}`);
  if (rows.length === 0) throw bad("The file has no rows under its header");
  if (rows.length > MAX_IMPORT_ROWS) throw bad(`Import at most ${MAX_IMPORT_ROWS} rows at a time`);

  const [categories, licences] = await Promise.all([
    prisma.category.findMany({ select: { id: true, slug: true } }),
    prisma.licence.findMany({ select: { id: true, code: true } }),
  ]);
  const categoryIds = new Map(categories.map(({ id, slug }) => [slug, id]));
  const licenceIds = new Map(licences.map(({ id, code }) => [code.toLowerCase(), id]));

  const checked = rows.map(({ line, values }) => {
    const errors: string[] = [];
    const [primary, ...others] = list(values.category).map((name) => {
      const id = categoryIds.get(slugify(name));
      if (!id) errors.push(`category: "${name}" does not exist`);
      return id;
    });
    const licenceId = values.licence ? licenceIds.get(values.licence.toLowerCase()) : null;
    if (licenceId === undefined) errors.push(`licence: "${values.licence}" does not exist`);
    const parsed = createResourceBody.safeParse({
      title: values.title,
      externalUrl: values.url,
      format: choice(values.format),
      summary: values.summary || undefined,
      difficulty: choice(values.difficulty),
      language: values.language || undefined,
      sourceName: values.source || undefined,
      accessType: choice(values.access),
      durationMinutes: values.duration_minutes ? Number(values.duration_minutes) : undefined,
      licenceId: licenceId ?? null,
      primaryCategoryId: primary,
      otherCategoryIds: others.filter((id) => id !== undefined),
      creators: list(values.creators),
      tags: list(values.tags),
      prerequisites: list(values.prerequisites),
    });
    if (!parsed.success) {
      for (const { path, message } of parsed.error.issues) {
        const field = { externalUrl: "url", primaryCategoryId: "category" }[String(path[0])];
        if (field === "category" && errors.length > 0) continue; // already named above
        errors.push(`${field ?? String(path[0])}: ${message}`);
      }
    }
    return { line, title: values.title || "(no title)", errors, body: parsed.data };
  });

  const links = checked.flatMap(({ body }) => body?.externalUrl ?? []);
  const existing = await prisma.resource.findMany({
    where: { externalUrl: { in: links } },
    select: { externalUrl: true },
  });
  const seen = new Set(existing.map(({ externalUrl }) => externalUrl));
  for (const row of checked) {
    const link = row.body?.externalUrl;
    if (!link) continue;
    if (seen.has(link)) row.errors.push("url: already in the library or earlier in this file");
    seen.add(link);
  }
  return checked;
};

const isReady = (row: { errors: string[]; body?: CreateResourceBody }) =>
  row.errors.length === 0 && row.body !== undefined;

export const resourceImportService = {
  async preview(csv: string) {
    const rows = await check(csv);
    return {
      readyCount: rows.filter(isReady).length,
      rows: rows.map(({ line, title, errors }): ImportRow => ({ line, title, errors })),
    };
  },

  /** Checks again, then adds the good rows as drafts. All of them are saved, or none. */
  async run(csv: string, actorUserId: string) {
    const ready = (await check(csv)).filter(isReady);
    if (ready.length === 0) throw new ApiError("No row can be imported", STATUS_CODES.BAD_REQUEST);
    await prisma.$transaction(
      async (tx) => {
        for (const { body } of ready) await createResource(tx, body!, actorUserId);
        await recordAudit(tx, {
          actorUserId,
          action: "resource.import",
          entityType: "resource",
          metadata: { count: ready.length },
        });
      },
      { timeout: 120_000, maxWait: 10_000 },
    );
    return { createdCount: ready.length };
  },
};
