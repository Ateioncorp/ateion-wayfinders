import { describe, expect, it } from "vitest";
import { webUrl, youtubeVideoId } from "./resourceUrl.js";

describe("webUrl", () => {
  it("removes tracking and keeps real parameters", () => {
    expect(webUrl.parse(" https://example.test/a?v=1&utm_source=x ")).toBe(
      "https://example.test/a?v=1",
    );
  });
  it.each(["javascript:alert(1)", "data:text/html,x", "example.test", "ftp://example.test"])(
    "refuses %s",
    (link) => expect(webUrl.safeParse(link).success).toBe(false),
  );
});

it.each([
  ["https://www.youtube.com/watch?v=abcdefghijk&t=3", "abcdefghijk"],
  ["https://youtu.be/abcdefghijk", "abcdefghijk"],
  ["https://youtube.com/shorts/abcdefghijk", "abcdefghijk"],
  ["https://www.youtube.com/playlist?list=abcdefghijk", null],
  ["https://notyoutube.com/watch?v=abcdefghijk", null],
])("finds the video ID in %s", (link, id) => expect(youtubeVideoId(link)).toBe(id));
