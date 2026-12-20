import { expect, it } from "vitest";
import { parseCsv } from "./csv.js";

it("reads quoted commas, quotes and line breaks, and reports the starting line", () => {
  const { columns, rows } = parseCsv(
    '\uFEFFTitle,Source Name\r\n"A, ""B""\nC",MIT\r\n\r\nPlain,\r\n',
  );
  expect(columns).toEqual(["title", "source_name"]);
  expect(rows).toEqual([
    { line: 2, values: { title: 'A, "B"\nC', source_name: "MIT" } },
    { line: 5, values: { title: "Plain", source_name: "" } },
  ]);
});

it("notices a quote that never closes", () => {
  expect(parseCsv('title\n"oops').isBroken).toBe(true);
  expect(parseCsv("").rows).toEqual([]);
});
