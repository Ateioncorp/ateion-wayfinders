import { describe, expect, it } from "vitest";
import { ACTS, JOURNEY, actAt, actVisibility, moodAt, stillAt, stormAt, walked, zoomAt } from "./timeline"; // prettier-ignore

describe("the story's timeline", () => {
  it("shows every act fully where its chapter link goes, and no other act with it", () => {
    for (const act of ACTS) {
      const visible = ACTS.filter(({ show }) => actVisibility(show, act.focus) > 0);
      expect(visible.map(({ id }) => id)).toEqual([act.id]);
      expect(actVisibility(act.show, act.focus)).toBe(1);
      expect(actAt(act.focus).id).toBe(act.id);
    }
  });

  it("never walks backwards, and arrives before passing through the arch", () => {
    for (let p = 0; p < 1; p += 0.01) expect(walked(p + 0.01)).toBeGreaterThanOrEqual(walked(p));
    expect(walked(0.8)).toBe(JOURNEY);
    expect(zoomAt(0.8)).toBe(0);
    expect(zoomAt(0.92)).toBe(1);
  });

  it("keeps the storm inside its act and the light continuous", () => {
    expect(stormAt(0.42)).toBe(1);
    expect(stormAt(0.2) + stormAt(0.64)).toBe(0);
    expect(moodAt(0)).toMatchObject({ from: "dawn", t: 0 });
    expect(moodAt(1)).toMatchObject({ to: "dusk" });
  });

  it("holds still pictures for reduced motion", () => {
    expect(stillAt(0.35)).toBe(stillAt(0.45));
  });
});
