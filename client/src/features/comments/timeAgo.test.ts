import { expect, it } from "vitest";
import { timeAgo } from "./timeAgo";

const now = Date.parse("2026-12-30T12:00:00Z");
const ago = (seconds: number) => new Date(now - seconds * 1000).toISOString();

it("reads just now under a minute", () => {
  expect(timeAgo(ago(20), now)).toBe("just now");
});
it("counts minutes, hours and days", () => {
  expect(timeAgo(ago(5 * 60), now)).toBe("5 minutes ago");
  expect(timeAgo(ago(3 * 3600), now)).toBe("3 hours ago");
  expect(timeAgo(ago(2 * 86400), now)).toBe("2 days ago");
});
it("never reads in the future for a slightly early clock", () => {
  expect(timeAgo(ago(-5), now)).toBe("just now");
});
