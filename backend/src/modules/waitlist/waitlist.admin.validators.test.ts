import { describe, expect, it } from "vitest";
import {
  adminWaitlistListQuery,
  waitlistEntryIdParams,
} from "./waitlist.admin.validators.js";

describe("waitlist admin validators", () => {
  it("accepts invited filters and defaults paging", () => {
    expect(adminWaitlistListQuery.parse({ invited: "yes" })).toMatchObject({
      page: 1,
      pageSize: 20,
      invited: "yes",
    });
  });

  it("treats blank filters as absent and refuses an unknown invited value", () => {
    expect(adminWaitlistListQuery.parse({ invited: "", search: "" })).toMatchObject({
      invited: undefined,
      search: undefined,
    });
    expect(adminWaitlistListQuery.safeParse({ invited: "maybe" }).success).toBe(false);
  });

  it("requires a uuid for entry routes", () => {
    expect(waitlistEntryIdParams.safeParse({ id: "not-a-uuid" }).success).toBe(false);
  });
});
