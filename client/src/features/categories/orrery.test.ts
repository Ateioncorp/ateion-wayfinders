import { describe, expect, it } from "vitest";
import { REST_ANGLE, placePlanets, rotationTo } from "./orrery";

describe("placePlanets", () => {
  it.each([0, 1, 5, 20, 33])("places every one of %i subjects once", (count) => {
    const planets = placePlanets(count);
    expect(planets).toHaveLength(count);
    expect(new Set(planets.map(({ ring, angle }) => `${ring}:${angle}`)).size).toBe(count);
  });
});

describe("rotationTo", () => {
  it("brings the planet to the resting place by the short way", () => {
    for (const current of [0, 90, -270, 725]) {
      for (const angle of [10, 180, 359, 475]) {
        const next = rotationTo(angle, current);
        expect((((angle + next - REST_ANGLE) % 360) + 360) % 360).toBeCloseTo(0);
        expect(Math.abs(next - current)).toBeLessThanOrEqual(180);
      }
    }
  });
});
