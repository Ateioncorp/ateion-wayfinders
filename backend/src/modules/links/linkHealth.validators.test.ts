import { describe, expect, it } from "vitest";
import { linkHealthQuery } from "./linkHealth.validators.js";

describe("link health validators", () => {
  it("defaults paging and turns a blank status filter into no filter", () => {
    expect(linkHealthQuery.parse({ status: "" })).toEqual({ page: 1, pageSize: 20 });
  });

  it("accepts known link statuses and refuses others", () => {
    expect(linkHealthQuery.parse({ status: "broken" }).status).toBe("broken");
    expect(linkHealthQuery.safeParse({ status: "gone" }).success).toBe(false);
  });
});
