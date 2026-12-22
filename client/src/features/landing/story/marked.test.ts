import { expect, it } from "vitest";
import { splitMarked } from "./marked";

it("marks the words between stars, and only those", () => {
  expect(splitMarked("A *clear path,* not a pile").map(({ word, marked }) => [word, marked])).toEqual([
    ["A", false],
    ["clear", true],
    ["path,", true],
    ["not", false],
    ["a", false],
    ["pile", false],
  ]);
  expect(splitMarked("one *word* only").filter(({ marked }) => marked)).toHaveLength(1);
  expect(splitMarked("no marks").every(({ marked }) => !marked)).toBe(true);
});
