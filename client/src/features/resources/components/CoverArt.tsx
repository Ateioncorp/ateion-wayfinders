import { FORMATS } from "../labels";

/** Sky, sun, far hills, near hills. Tokens only. */
const SCENES = [
  ["art-gold", "art-snow", "art-clay", "art-pine"],
  ["world-day-top", "art-snow", "world-day-far", "world-day-near"],
  ["art-clay", "premium", "art-clay-deep", "world-dusk-near"],
  ["art-night-low", "art-snow", "world-dusk-far", "night"],
  ["art-sage", "premium", "art-leaf", "art-pine"],
  ["world-dusk-mid", "world-dusk-low", "world-dusk-far", "world-dusk-near"],
] as const;

/** A steady number from 0 to 1, so one resource always has the same cover. */
const seeded = (text: string, salt: number) => {
  let hash = 2166136261 ^ salt;
  for (const character of text) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return ((hash ^ (hash >>> 15)) >>> 0) / 4294967296;
};

/** A small landscape drawn from the resource's own address, with its format on a disc. */
export function CoverArt({ slug, format }: { slug: string; format: string }) {
  const at = (salt: number) => seeded(slug, salt);
  const [sky, sun, far, near] = SCENES[Math.floor(at(1) * SCENES.length)]!;
  const colour = (token: string) => `var(--${token})`;
  const x = Math.round(60 + at(2) * 200);
  const y = Math.round(38 + at(3) * 46);
  const peak = Math.round(70 + at(4) * 180);
  const ridge = Math.round(82 + at(5) * 26);
  const bend = Math.round(118 + at(6) * 26);
  const Icon = (FORMATS[format] ?? FORMATS.other!).icon;

  return (
    <div className="relative overflow-hidden" aria-hidden>
      <svg
        viewBox="0 0 320 180"
        preserveAspectRatio="xMidYMid slice"
        className="block aspect-[16/9] w-full transition-transform duration-700 ease-out group-hover:scale-105"
      >
        <rect width="320" height="180" fill={colour(sky)} />
        <circle cx={x} cy={y} r="44" fill={colour(sun)} opacity="0.25" />
        <circle cx={x} cy={y} r="24" fill={colour(sun)} />
        <path
          d={`M0 ${ridge + 34} L ${peak - 62} ${ridge + 6} L ${peak} ${ridge - 34} L ${peak + 54} ${ridge + 8} L ${peak + 96} ${ridge - 12} L 320 ${ridge + 32} V 180 H 0 Z`}
          fill={colour(far)}
        />
        <path
          d={`M0 ${bend} C 80 ${bend - 34} 150 ${bend + 22} 210 ${bend - 4} S 290 ${bend - 22} 320 ${bend} V 180 H 0 Z`}
          fill={colour(near)}
        />
      </svg>
      <span className="absolute bottom-3 left-3 grid size-10 place-items-center rounded-full bg-card text-foreground">
        <Icon className="size-5" />
      </span>
    </div>
  );
}
