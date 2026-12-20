import { expect, it, vi } from "vitest";
import { phrasesOf, withSynonyms } from "./resources.search.js";

vi.mock("@/lib/prisma.js", () => ({ prisma: {} }));

it("looks up single words and short phrases", () => {
  expect(phrasesOf("Machine  Learning basics")).toEqual([
    "machine", "machine learning", "machine learning basics", "learning", "learning basics", "basics",
  ]); // prettier-ignore
});

it("swaps synonyms in both directions, whole words only", () => {
  const pairs = [{ term: "AI", synonym: "artificial intelligence" }];
  expect(withSynonyms("AI ethics", pairs)).toEqual(["AI ethics", "artificial intelligence ethics"]);
  expect(withSynonyms("artificial intelligence", pairs)).toContain("ai");
  expect(withSynonyms("air travel", pairs)).toEqual(["air travel"]);
});
