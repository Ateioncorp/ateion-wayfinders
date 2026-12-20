import { describe, expect, it } from "vitest";
import { createTokens, parseHex } from "./palette";
import { MAX_OWN_STARS } from "./night";
import { TAB_COUNT, TabStorm } from "./tabs";
import { World } from "./world";

/** Accepts every canvas call, and fails on a coordinate that is not a number. */
const fakeCanvas = () => {
  const gradient = { addColorStop: () => {} };
  return new Proxy({} as Record<string, unknown>, {
    get: (target, key: string) =>
      key in target
        ? target[key]
        : (...args: unknown[]) => {
            if (args.some((arg) => typeof arg === "number" && !Number.isFinite(arg))) {
              throw new Error(`${key}(${args.join(", ")})`);
            }
            return gradient;
          },
  }) as unknown as CanvasRenderingContext2D;
};
const tokens = createTokens(() => "#336699");

it("reads short and long colour values", () => {
  expect(parseHex(" #fff")).toEqual([255, 255, 255]);
  expect(parseHex("#0e1638")).toEqual([14, 22, 56]);
});

describe("World", () => {
  it.each([
    [1440, 900],
    [390, 844],
    [844, 390],
    [3440, 1440],
  ])("draws the whole story at %i x %i", (w, h) => {
    const world = new World(fakeCanvas(), tokens, { display: "serif", text: "sans-serif" });
    for (let p = 0; p <= 1; p += 0.01) {
      world.render(w, h, 2, p, p * 60, 0.016, { x: w / 2, y: h / 2 });
    }
  });

  it("waits while the canvas has no size, then draws", () => {
    const world = new World(fakeCanvas(), tokens, { display: "serif", text: "sans-serif" });
    const pointer = { x: 10, y: 10 };
    for (const [w, h] of [[0, 0], [0, 600], [800, 0], [800, 600]] as const) {
      world.render(w, h, 1, 0.4, 1, 0.016, pointer);
    } // prettier-ignore
    expect(world.toWorld(pointer).x).toBeGreaterThan(0);
  });

  it("keeps the reader's stars, up to a limit", () => {
    const world = new World(fakeCanvas(), tokens, { display: "serif", text: "sans-serif" });
    world.render(800, 600, 1, 1, 0, 0, null);
    for (let i = 0; i < MAX_OWN_STARS + 5; i++) world.addStar({ x: i, y: i });
    expect(world.ownStars).toBe(MAX_OWN_STARS);
  });
});

describe("TabStorm", () => {
  const settle = (storm: TabStorm, pointer: { x: number; y: number } | null) => {
    for (let i = 0; i < 60; i++) storm.update(0.016, 1600, 900, 5, 1, false, pointer);
  };

  it("closes one tab per tap, and only when the tap hits one", () => {
    const storm = new TabStorm();
    settle(storm, null);
    expect(storm.closeAt({ x: -500, y: -500 })).toBe(false);

    let hits = 0;
    for (let at = 0; at < 4000 && hits === 0; at++) {
      if (storm.closeAt({ x: 800 + (at % 80) * 10, y: 100 + Math.floor(at / 80) * 14 })) hits++;
    }
    expect(hits).toBe(1);
    expect(storm.open).toBe(TAB_COUNT - 1);
  });

  it("closes all and opens them again", () => {
    const storm = new TabStorm();
    settle(storm, { x: 1200, y: 400 });
    storm.closeAll();
    expect(storm.open).toBe(0);
    storm.reopen();
    expect(storm.open).toBe(TAB_COUNT);
  });
});
