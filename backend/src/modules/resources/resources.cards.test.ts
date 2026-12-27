import { describe, expect, it } from "vitest";
import { toCard } from "./resources.cards.js";

const row = (over: object) =>
  ({
    id: "r1",
    slug: "r1",
    title: "R1",
    tier: "free",
    externalUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnailUrl: null,
    details: {},
    resourceCategories: [],
    resourceCreators: [],
    resourceQualityLabels: [],
    ...over,
  }) as unknown as Parameters<typeof toCard>[0];

describe("toCard", () => {
  it("gives a free YouTube video its thumbnail, and never the link", () => {
    const card = toCard(row({}));
    expect(card.thumbnailUrl).toBe("https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg");
    expect(card).not.toHaveProperty("externalUrl");
  });

  it("does not give away a Premium video through its thumbnail", () => {
    const card = toCard(row({ tier: "premium" }));
    expect(card.thumbnailUrl).toBeNull();
    expect(JSON.stringify(card)).not.toContain("dQw4w9WgXcQ");
  });

  it("uses our own picture when there is one, and none for other sites", () => {
    expect(toCard(row({ thumbnailUrl: "https://a.example/p.jpg" })).thumbnailUrl).toBe(
      "https://a.example/p.jpg",
    );
    expect(toCard(row({ externalUrl: "https://example.com/a" })).thumbnailUrl).toBeNull();
  });
});
