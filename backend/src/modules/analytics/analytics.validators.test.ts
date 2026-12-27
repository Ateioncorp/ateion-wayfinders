import { describe, expect, it } from "vitest";
import { analyticsQuery, zeroResultQuery } from "./analytics.validators.js";

describe("analytics validators", () => {
  it("defaults the range to 30 days and caps it at 90", () => {
    expect(analyticsQuery.parse({})).toEqual({ days: 30 });
    expect(analyticsQuery.parse({ days: "7" })).toEqual({ days: 7 });
    expect(analyticsQuery.safeParse({ days: "91" }).success).toBe(false);
  });

  it("defaults zero-result paging", () => {
    expect(zeroResultQuery.parse({})).toEqual({ page: 1, pageSize: 20 });
  });
});
