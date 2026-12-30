import { describe, expect, it } from "vitest";
import { createCommentBody, listCommentsQuery } from "./comments.validators.js";

describe("createCommentBody", () => {
  it("trims the text", () => {
    expect(createCommentBody.parse({ body: "  Great video  " }).body).toBe("Great video");
  });
  it("refuses an empty or spaces-only comment", () => {
    expect(createCommentBody.safeParse({ body: "   " }).success).toBe(false);
  });
  it("refuses more than 1000 characters", () => {
    expect(createCommentBody.safeParse({ body: "a".repeat(1001) }).success).toBe(false);
  });
  it("refuses a parent that is not an id", () => {
    expect(createCommentBody.safeParse({ body: "Hi", parentId: "nope" }).success).toBe(false);
  });
});

describe("listCommentsQuery", () => {
  it("shows 10 per page by default and at most 50", () => {
    expect(listCommentsQuery.parse({}).pageSize).toBe(10);
    expect(listCommentsQuery.safeParse({ pageSize: "51" }).success).toBe(false);
  });
});
