import { expect, it } from "vitest";
import { loginPath, nextPath } from "./nextPath";

it("returns to a page on this site", () => {
  const path = "/explore?q=light&page=2";
  expect(nextPath(new URL(loginPath(path), "http://x.test").search)).toBe(path);
});

it.each(["https://evil.test", "//evil.test", "/\\evil.test", "javascript:alert(1)", ""])(
  "ignores %s",
  (path) => expect(nextPath(`?${new URLSearchParams({ next: path })}`)).toBe("/home"),
);
