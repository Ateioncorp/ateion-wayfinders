import { z } from "zod";
const columns = [
  "title",
  "summary",
  "format",
  "sourceName",
  "externalUrl",
  "category",
  "rightsNotes",
];
export const header = columns.join(",");
export function parseCsv(text: string) {
  const [first, ...lines] = text.trim().split(/\r?\n/);
  if (first !== header || !lines.length || lines.length > 200)
    throw Error("Use the displayed header and 1–200 rows.");
  return lines.map((line, i) => {
    const values = Array.from((line + ",").matchAll(/(?:"((?:[^"]|"")*)"|([^",]*)),/g));
    if (values.length !== columns.length || values.map((m) => m[0]).join("") !== line + ",")
      throw Error("Invalid CSV at row " + (i + 2));
    const row = Object.fromEntries(
      columns.map((key, j) => [
        key,
        (values[j]?.[1] ?? values[j]?.[2] ?? "").replaceAll('""', '"').trim(),
      ]),
    );
    if (
      Object.values(row).includes("") ||
      !z.url({ protocol: /^https?$/ }).safeParse(row.externalUrl).success
    )
      throw Error("Missing field or invalid link at row " + (i + 2));
    return row;
  });
}
