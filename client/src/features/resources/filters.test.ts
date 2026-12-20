import { expect, it } from "vitest";
import { countNarrowing, explorePath, readFilters } from "./filters";

const read = (search: string) => {
  const params = new URLSearchParams(search);
  return readFilters((name) => params.get(name));
};

it("reads the address bar and writes it back the same", () => {
  const filters = read("q=light+waves&format=course&page=3&junk=1&level=");
  expect(filters).toEqual({ q: "light waves", format: "course", page: 3 });
  expect(read(explorePath(filters).split("?")[1]!)).toEqual(filters);
});

it.each(["page=-2", "page=abc", "page=0", ""])("falls back to page 1 for %s", (search) =>
  expect(read(search).page).toBe(1),
);

it("counts filters, not the search or the order", () => {
  expect(countNarrowing(read("q=a&sort=title&format=course&language=hi"))).toBe(2);
  expect(explorePath({ page: 1 })).toBe("/explore");
});
