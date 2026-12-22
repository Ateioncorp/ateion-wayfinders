import { describe, expect, it } from "vitest";
import { ACTS, actAt, actVisibility, progressOf, stillAt } from "./timeline";

describe("the story's timeline", () => {
  it("shows every act fully where its chapter link goes, and no other act with it", () => {
    for (const act of ACTS) {
      const visible = ACTS.filter(({ show }) => actVisibility(show, act.focus) > 0);
      expect(visible.map(({ id }) => id)).toEqual([act.id]);
      expect(actVisibility(act.show, act.focus)).toBe(1);
      expect(actAt(act.focus).id).toBe(act.id);
    }
  });

  it("tells the acts in order, without overlapping", () => {
    for (let index = 1; index < ACTS.length; index++) {
      expect(ACTS[index]!.show[0]).toBeGreaterThanOrEqual(ACTS[index - 1]!.show[3]);
    }
  });

  it("holds still pictures for reduced motion", () => {
    expect(stillAt(0.35)).toBe(stillAt(0.45));
  });

  it("measures progress from the top of the section to its end", () => {
    expect(progressOf(0, 5000, 1000)).toBe(0);
    expect(progressOf(-2000, 5000, 1000)).toBe(0.5);
    expect(progressOf(-9000, 5000, 1000)).toBe(1);
    expect(progressOf(400, 5000, 1000)).toBe(0);
  });
});
