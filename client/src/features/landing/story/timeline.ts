import { clamp, smooth } from "./math";

/**
 * The story runs from 0 to 1 over the length of its section. `show` is when an act's text fades in
 * and out: [in from, in to, out from, out to]. `focus` is where its chapter link scrolls to.
 */
export const ACTS = [
  { id: "curious", label: "Curious", focus: 0, show: [-2, -1, 0.08, 0.12], tone: "light" },
  {
    id: "question",
    label: "The question",
    focus: 0.22,
    show: [0.14, 0.18, 0.27, 0.31],
    tone: "light",
  },
  {
    id: "storm",
    label: "The tab storm",
    focus: 0.42,
    show: [0.34, 0.38, 0.47, 0.51],
    tone: "dark",
  },
  { id: "path", label: "A clear path", focus: 0.62, show: [0.54, 0.58, 0.67, 0.71], tone: "light" },
  {
    id: "wayfinders",
    label: "Wayfinders",
    focus: 0.81,
    show: [0.74, 0.78, 0.84, 0.88],
    tone: "light",
  },
  { id: "library", label: "Your shelf", focus: 1, show: [0.91, 0.95, 2, 3], tone: "dark" },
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

/** The act being read, or the next one as soon as its words start to arrive. */
export const actAt = (p: number) =>
  ACTS.reduce(
    (current, act) => (p >= act.show[0] ? act : current),
    ACTS[0] as (typeof ACTS)[number],
  );

/** For reduced motion: the middle of the current act, so the story is a set of still pictures. */
export const stillAt = (p: number) => actAt(p).focus;

/** How far down a section the story is: 0 when it sticks, 1 when it lets go. */
export const progressOf = (top: number, height: number, screen: number) =>
  clamp(-top / Math.max(1, height - screen));
