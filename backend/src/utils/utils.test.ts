import { describe, expect, it } from "vitest";
import { z } from "zod";
import { paginated, paginationQuery, toSkipTake } from "./pagination.js";
import { slugify } from "./slug.js";

describe("slugify", () => {
  it.each([
    ["Science & Mathematics", "science-and-mathematics"],
    ["  Health, Fitness & Human Performance ", "health-fitness-and-human-performance"],
    ["Café", "cafe"],
    ["!!!", ""],
  ])("%s -> %s", (input, output) => {
    expect(slugify(input)).toBe(output);
  });
});

describe("pagination", () => {
  const schema = z.object(paginationQuery);

  it("applies defaults and converts query strings", () => {
    expect(schema.parse({})).toEqual({ page: 1, pageSize: 20 });
    expect(schema.parse({ page: "3", pageSize: "10" })).toEqual({ page: 3, pageSize: 10 });
  });

  it("refuses a page size above 100", () => {
    expect(schema.safeParse({ pageSize: "101" }).success).toBe(false);
  });

  it("computes skip, take and total pages", () => {
    expect(toSkipTake({ page: 3, pageSize: 10 })).toEqual({ skip: 20, take: 10 });
    expect(paginated(["a"], 21, { page: 3, pageSize: 10 }).totalPages).toBe(3);
  });
});
