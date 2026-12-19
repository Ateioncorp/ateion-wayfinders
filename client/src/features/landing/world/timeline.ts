import { clamp, smooth } from "./math";
import type { Mood } from "./palette";

/**
 * The story runs from 0 to 1 over the length of its section. `show` is when an act's text fades in
 * and out: [in from, in to, out from, out to]. `focus` is where its chapter link scrolls to.
 */
export const ACTS = [
  { id: "dawn", label: "Dawn", focus: 0, show: [-2, -1, 0.06, 0.1], tone: "light" },
  {
    id: "question",
    label: "The question",
    focus: 0.2,
    show: [0.12, 0.16, 0.25, 0.29],
    tone: "light",
  },
  { id: "storm", label: "The storm", focus: 0.42, show: [0.33, 0.37, 0.47, 0.51], tone: "dark" },
  { id: "route", label: "The route", focus: 0.64, show: [0.55, 0.59, 0.69, 0.73], tone: "light" },
  { id: "arch", label: "The arch", focus: 0.79, show: [0.75, 0.775, 0.82, 0.845], tone: "dark" },
  { id: "night", label: "Your sky", focus: 1, show: [0.91, 0.95, 2, 3], tone: "dark" },
] as const satisfies readonly {
  id: string;
  label: string;
  focus: number;
  show: readonly [number, number, number, number];
  tone: "light" | "dark";
}[];
export type ActId = (typeof ACTS)[number]["id"];

export const actVisibility = (show: readonly [number, number, number, number], p: number) =>
  smooth(show[0], show[1], p) * (1 - smooth(show[2], show[3], p));

/** The act being read, or the one just left while nothing is on screen. */
export const actAt = (p: number) =>
  ACTS.reduce(
    (current, act) => (p >= act.show[0] ? act : current),
    ACTS[0] as (typeof ACTS)[number],
  );

/** For reduced motion: the middle of the current act, so the world is a set of still pictures. */
export const stillAt = (p: number) => actAt(p).focus;

const MOODS: [number, Mood][] = [
  [0.24, "dawn"], [0.35, "storm"], [0.48, "storm"], [0.57, "day"], [0.67, "day"], [0.77, "dusk"],
]; // prettier-ignore

export const moodAt = (p: number): { from: Mood; to: Mood; t: number } => {
  const next = MOODS.findIndex(([at]) => p < at);
  if (next === 0) return { from: "dawn", to: "dawn", t: 0 };
  if (next === -1) return { from: "dusk", to: "dusk", t: 0 };
  const [a, from] = MOODS[next - 1]!;
  const [b, to] = MOODS[next]!;
  return { from, to, t: smooth(a, b, p) };
};

/** World units walked by the end. */
export const JOURNEY = 5200;
export const FLAGS = [3700, 4080, 4460] as const;

export const walked = (p: number) => JOURNEY * clamp(p / 0.79);
/** Height of the land at a point of the walk: flat, then the climb during "the route". */
export const elevation = (x: number) => 560 * smooth(3500, 5000, x);
/** How much of the storm of tabs is in view. */
export const stormAt = (p: number) => smooth(0.31, 0.38, p) * (1 - smooth(0.49, 0.555, p));
/** The traveller walks into the arch, then we follow. */
export const enteringAt = (p: number) => smooth(0.79, 0.84, p);
export const zoomAt = (p: number) => clamp((p - 0.825) / 0.085);
export const nightAt = (p: number) => smooth(0.88, 0.97, p);
