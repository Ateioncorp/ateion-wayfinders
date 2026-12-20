import { expect, it } from "vitest";
import { priceText, termText } from "./price";

it("writes rupees the Indian way", () => {
  expect(priceText(3_500_000)).toBe("₹35,000");
  expect(priceText(12_345_600)).toBe("₹1,23,456");
});

it("names the term", () => {
  expect(termText(1, "x")).toBe("1 month");
  expect(termText(12, "x")).toBe("12 months");
  expect(termText(null, "Special")).toBe("Special");
});
