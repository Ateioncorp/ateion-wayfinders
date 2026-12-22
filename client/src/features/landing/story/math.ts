export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
/** 0 before `from`, 1 after `to`, with a soft start and stop. */
export const smooth = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};
