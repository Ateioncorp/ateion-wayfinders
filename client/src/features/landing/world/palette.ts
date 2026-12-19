import { lerp } from "./math";

export type Rgb = readonly [number, number, number];
export type Mood = "dawn" | "storm" | "day" | "dusk";
export interface Light {
  top: Rgb;
  mid: Rgb;
  low: Rgb;
  far: Rgb;
  near: Rgb;
}
/** Reads a theme token such as "art-clay". The canvas has no colours of its own. */
export type Tokens = (name: string) => Rgb;

export const parseHex = (value: string): Rgb => {
  const hex = value.trim().replace("#", "");
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  const part = (at: number) => parseInt(full.slice(at, at + 2), 16) || 0;
  return [part(0), part(2), part(4)];
};

/** Looks each token up once. `read` gives the raw CSS value. */
export const createTokens = (read: (name: string) => string): Tokens => {
  const cache = new Map<string, Rgb>();
  return (name) => {
    let colour = cache.get(name);
    if (!colour) cache.set(name, (colour = parseHex(read(name))));
    return colour;
  };
};

export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
export const css = ([r, g, b]: Rgb, alpha = 1) =>
  `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${alpha})`;

export const lightOf = (tokens: Tokens, mood: Mood): Light => ({
  top: tokens(`world-${mood}-top`),
  mid: tokens(`world-${mood}-mid`),
  low: tokens(`world-${mood}-low`),
  far: tokens(`world-${mood}-far`),
  near: tokens(`world-${mood}-near`),
});
export const mixLight = (a: Light, b: Light, t: number): Light => ({
  top: mix(a.top, b.top, t),
  mid: mix(a.mid, b.mid, t),
  low: mix(a.low, b.low, t),
  far: mix(a.far, b.far, t),
  near: mix(a.near, b.near, t),
});
