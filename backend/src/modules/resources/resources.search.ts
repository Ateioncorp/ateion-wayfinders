import { Prisma } from "@/generated/prisma/client.js";
import { prisma } from "@/lib/prisma.js";
import { toSkipTake } from "@/utils/pagination.js";
import type { ListResourcesQuery } from "./resources.validators.js";

const MAX_VARIANTS = 6;
/** How alike a title must be to match a misspelt search. 1 is the same text. */
const TYPO_TOLERANCE = 0.45;

const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);

/** Every run of up to three words: "ai for film" gives "ai", "ai for", "ai for film", "for"... */
export const phrasesOf = (text: string) => {
  const all = words(text).slice(0, 12);
  return all.flatMap((_, at) =>
    [1, 2, 3]
      .filter((size) => at + size <= all.length)
      .map((size) => all.slice(at, at + size).join(" ")),
  );
};

/** The search itself, then the same search with each known synonym swapped in. */
export const withSynonyms = (text: string, pairs: { term: string; synonym: string }[]) => {
  const padded = ` ${words(text).join(" ")} `;
  const variants = pairs.flatMap(({ term, synonym }) =>
    [
      [term, synonym],
      [synonym, term],
    ].flatMap(([from, to]) => {
      const part = ` ${from!.toLowerCase()} `;
      return padded.includes(part) ? [padded.replace(part, ` ${to!.toLowerCase()} `).trim()] : [];
    }),
  );
  return [...new Set([text, ...variants])].slice(0, MAX_VARIANTS);
};

const textMatch = async (q: string) => {
  const phrases = phrasesOf(q);
  const pairs = await prisma.searchSynonym.findMany({
    where: {
      OR: [
        { term: { in: phrases, mode: "insensitive" } },
        { synonym: { in: phrases, mode: "insensitive" } },
      ],
    },
    select: { term: true, synonym: true },
    take: 20,
  });
  const query = Prisma.join(
    withSynonyms(q, pairs).map((text) => Prisma.sql`websearch_to_tsquery('english', ${text})`),
    " || ",
  );
  const contains = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  // People also search for a maker, a source or a topic, which are not in the title.
  const named = Prisma.sql`(
    r.source_name ILIKE ${contains}
    OR EXISTS (SELECT 1 FROM resource_creators rc JOIN creators c ON c.id = rc.creator_id
               WHERE rc.resource_id = r.id AND c.name ILIKE ${contains})
    OR EXISTS (SELECT 1 FROM resource_tags rt JOIN tags t ON t.id = rt.tag_id
               WHERE rt.resource_id = r.id AND t.name ILIKE ${contains}))`;
  return {
    where: Prisma.sql`(r.search_vector @@ (${query})
      OR word_similarity(${q}, r.title) >= ${TYPO_TOLERANCE} OR ${named})`,
    rank: Prisma.sql`ts_rank(r.search_vector, (${query})) * 2
      + word_similarity(${q}, r.title) + CASE WHEN ${named} THEN 0.4 ELSE 0 END`,
  };
};

const MINUTES = Prisma.sql`(r.details->>'durationMinutes')::int`;
const DURATION_SQL = {
  short: Prisma.sql`${MINUTES} < 30`,
  medium: Prisma.sql`${MINUTES} BETWEEN 30 AND 180`,
  long: Prisma.sql`${MINUTES} > 180`,
};

/** The ids of one page of published resources, in order, with the number of matches. */
export const findResourceIds = async (query: ListResourcesQuery) => {
  const { q, category, format, difficulty, access, tier, duration, language, source } = query;
  const match = q ? await textMatch(q) : null;
  const where = [
    Prisma.sql`r.workflow_status = 'published'`,
    match?.where,
    // A category also shows what is filed under its sub-categories.
    category &&
      Prisma.sql`EXISTS (
        SELECT 1 FROM resource_categories rc
        JOIN categories c ON c.id = rc.category_id
        LEFT JOIN categories parent ON parent.id = c.parent_id
        WHERE rc.resource_id = r.id AND (c.slug = ${category} OR parent.slug = ${category}))`,
    format && Prisma.sql`r.format = ${format}::resource_format`,
    // "All levels" suits everyone, so it stays in when a level is chosen.
    difficulty && Prisma.sql`r.difficulty IN (${difficulty}::difficulty_level, 'all_levels')`,
    access && Prisma.sql`r.access_type = ${access}::access_type`,
    tier && Prisma.sql`r.tier = ${tier}::content_tier`,
    duration && DURATION_SQL[duration],
    language && Prisma.sql`r.language = ${language}`,
    source && Prisma.sql`r.source_name = ${source}`,
  ].filter((part) => part instanceof Prisma.Sql);

  const sort = query.sort ?? (q ? "relevance" : "newest");
  const order =
    sort === "title"
      ? Prisma.sql`r.title ASC`
      : sort === "relevance" && match
        ? Prisma.sql`${match.rank} DESC, r.published_at DESC`
        : Prisma.sql`r.published_at DESC`;
  const { skip, take } = toSkipTake(query);
  const filters = Prisma.join(where, " AND ");

  const [rows, [count]] = await Promise.all([
    prisma.$queryRaw<{ id: string }[]>`
      SELECT r.id FROM resources r WHERE ${filters}
      ORDER BY ${order}, r.id LIMIT ${take} OFFSET ${skip}`,
    prisma.$queryRaw<[{ total: number }]>`
      SELECT count(*)::int AS total FROM resources r WHERE ${filters}`,
  ]);
  return { ids: rows.map(({ id }) => id), total: count.total };
};
