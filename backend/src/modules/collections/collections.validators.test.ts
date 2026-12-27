import { describe, expect, it } from "vitest";
import {
  createCuratedCollectionBody,
  setCollectionItemsBody,
  updateCuratedCollectionBody,
} from "./collections.validators.js";

describe("curated collection validators", () => {
  it("defaults a new collection to unfeatured with no rank", () => {
    expect(createCuratedCollectionBody.parse({ title: "  Start here  " })).toEqual({
      title: "Start here",
      isFeatured: false,
      featuredRank: null,
    });
  });

  it("refuses a slug with spaces or capitals", () => {
    expect(
      createCuratedCollectionBody.safeParse({ title: "Maths", slug: "Maths 101" }).success,
    ).toBe(false);
  });

  it("allows clearing the featured rank and description", () => {
    expect(updateCuratedCollectionBody.parse({ featuredRank: null, description: "" })).toEqual({
      featuredRank: null,
      description: null,
    });
  });

  it("caps items in one collection at 100 and requires uuids", () => {
    const ids = Array.from({ length: 101 }, (_, index) =>
      `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    );
    expect(setCollectionItemsBody.safeParse({ resourceIds: ids }).success).toBe(false);
    expect(setCollectionItemsBody.safeParse({ resourceIds: ["nope"] }).success).toBe(false);
  });
});
