/** Diameter of each ring, as a share of the map. */
export const RING_SIZES = [0.42, 0.7, 0.98] as const;
/** Where the chosen subject comes to rest: the left, beside its question. */
export const REST_ANGLE = 180;

export interface Planet {
  ring: number;
  angle: number;
}

/** Spreads the subjects over the rings, with more on the larger ones. */
export const placePlanets = (count: number): Planet[] => {
  const total = RING_SIZES.reduce((sum, size) => sum + size, 0);
  const perRing = RING_SIZES.map((size) => Math.floor((count * size) / total));
  perRing[perRing.length - 1]! += count - perRing.reduce((sum, n) => sum + n, 0);
  return perRing.flatMap((inRing, ring) =>
    Array.from({ length: inRing }, (_, index) => ({
      ring,
      angle: REST_ANGLE + ring * 25 + (index * 360) / inRing,
    })),
  );
};

/** The next rotation that brings `angle` to rest, going the short way round from `current`. */
export const rotationTo = (angle: number, current: number) => {
  const delta = ((((REST_ANGLE - angle - current) % 360) + 540) % 360) - 180;
  return current + delta;
};
