import { useId, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import styles from "./ArchScene.module.css";

/** The four moments of the journey, in order. */
export type Chapter = "question" | "clutter" | "route" | "night";

interface ArchSceneProps {
  chapter: Chapter;
  /** How many of the 6 constellation stars are lit at night. All by default. */
  litStars?: number;
  className?: string;
}

const PATH =
  "M236 520 C 214 486 300 474 284 440 S 182 424 202 388 S 288 368 264 338 S 232 320 242 298";
/** The skyline. Fog and dusk use the same shape, so they tint the land and not the sky. */
const FAR_HILLS =
  "M100 352 C 140 318 176 322 204 306 C 224 294 258 284 284 310 C 316 338 350 318 380 340 V520 H100 Z";
const WAYPOINTS = [
  [284, 440, 1],
  [202, 388, 0.85],
  [264, 338, 0.7],
  [242, 298, 0.6],
] as const;
/** Open browser tabs: x, y, rotation. */
const TABS = [
  [128, 196, -14],
  [206, 150, 8],
  [286, 186, 16],
  [166, 262, 10],
  [248, 246, -8],
  [322, 276, -18],
  [140, 344, -6],
  [222, 330, 14],
  [300, 360, 6],
  [188, 412, -16],
  [270, 426, -4],
] as const;
export const STAR_COUNT = 6;
const CONSTELLATION = [
  [160, 236],
  [198, 180],
  [244, 206],
  [276, 140],
  [326, 182],
  [304, 244],
] as const;
const FAINT_STARS = [
  [132, 198], [150, 160], [184, 132], [222, 118], [236, 158], [262, 104], [300, 118], [344, 150],
  [356, 214], [340, 258], [268, 252], [220, 250], [186, 222], [124, 258], [318, 216], [206, 96],
] as const; // prettier-ignore

const delay = (index: number, step: number) =>
  ({ "--delay": `${index * step}ms` }) as CSSProperties;

function Sprig({ flowers }: { flowers: "berries" | "blooms" }) {
  const leaves = [
    [0, -18, -24, 1],
    [-2, -44, 206, 1],
    [-1, -70, -38, 0.95],
    [3, -96, 220, 0.85],
    [7, -122, -48, 0.75],
    [12, -146, 232, 0.6],
  ] as const;
  return (
    <>
      <path d="M0 0 C -6 -50 -2 -110 20 -176" className={styles.stem} />
      {leaves.map(([x, y, rotate, scale], index) => (
        <path
          key={y}
          d="M0 0 C 8 -15 26 -19 42 -10 C 32 5 12 9 0 0 Z M3 -1 L 34 -9"
          transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}
          fill={index % 2 ? "var(--art-sage)" : "var(--art-leaf)"}
          stroke="var(--art-pine)"
          strokeWidth="1"
        />
      ))}
      {flowers === "berries" ? (
        <g stroke="var(--art-pine)" strokeWidth="1">
          <path
            d="M8 -126 L -12 -158 M4 -104 L -20 -128 M14 -152 L 2 -182 M20 -176 L 26 -196"
            fill="none"
          />
          {[
            [-12, -160],
            [-21, -130],
            [1, -184],
            [27, -198],
            [-2, -146],
            [34, -180],
          ].map(([cx, cy]) => (
            <circle key={cx} cx={cx} cy={cy} r="5" fill="var(--art-clay)" />
          ))}
        </g>
      ) : (
        <g stroke="var(--art-clay-deep)" strokeWidth="1" fill="var(--art-clay)">
          {[
            [20, -178, 8, 1.1],
            [-14, -150, -34, 0.8],
          ].map(([x, y, rotate, scale]) => (
            <path
              key={x}
              transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}
              d="M0 2 C -15 -3 -15 -19 -10 -26 C -6 -19 -4 -18 0 -30 C 4 -18 6 -19 10 -26 C 15 -19 15 -3 0 2 Z M0 0 V -18"
            />
          ))}
          <path d="M10 -132 Q -4 -138 -14 -150" fill="none" />
        </g>
      )}
    </>
  );
}

const Sparkle = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <path
    transform={`translate(${x} ${y}) scale(${size})`}
    d="M0 -10 Q 1 -1 10 0 Q 1 1 0 10 Q -1 1 -10 0 Q -1 -1 0 -10 Z"
    fill="var(--art-gold)"
  />
);

/**
 * A view through an arch. The frame never moves; the landscape inside it changes with the chapter.
 * Decorative: the text beside it carries the meaning. All movement is CSS, in the module file.
 */
export function ArchScene({ chapter, litStars = STAR_COUNT, className }: ArchSceneProps) {
  const id = useId();
  const clip = `${id}-opening`;
  const sky = (name: string) => `${id}-${name}`;

  return (
    <svg
      viewBox="-44 18 568 518"
      data-chapter={chapter}
      className={cn(styles.scene, className)}
      aria-hidden
      focusable="false"
    >
      <defs>
        <clipPath id={clip}>
          <path d="M104 512 V220 A136 136 0 0 1 376 220 V512 Z" />
        </clipPath>
        {["dawn", "fog", "day", "night"].map((name) => (
          <linearGradient key={name} id={sky(name)} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: `var(--art-${name}-top)` }} />
            <stop offset="0.7" style={{ stopColor: `var(--art-${name}-low)` }} />
          </linearGradient>
        ))}
      </defs>

      {/* Outside the arch */}
      <g transform="translate(24 512)">
        <g className={styles.sprout}>
          <Sprig flowers="berries" />
        </g>
      </g>
      <g transform="translate(456 512) scale(-1 1)">
        <g className={styles.sprout} style={delay(1, 180)}>
          <Sprig flowers="blooms" />
        </g>
      </g>
      <g transform="translate(26 112)" stroke="var(--art-pine)" strokeWidth="1.2">
        <circle r="15" fill="var(--art-gold)" />
        <path d="M-13 -6 H 12 M -15 2 H 14" opacity="0.4" />
        <path d="M-14 6 C -34 16 -32 22 -10 14 S 34 -14 26 -18 C 22 -20 16 -14 13 -8" fill="none" />
      </g>
      <g transform="translate(452 112)" fill="none" stroke="var(--art-clay)" strokeWidth="1">
        <ellipse rx="46" ry="17" transform="rotate(-32)" />
        <ellipse rx="46" ry="17" transform="rotate(32)" />
        <circle r="5" fill="var(--art-clay)" />
        <circle cx="38" cy="-24" r="5" fill="var(--art-gold)" stroke="var(--art-pine)" />
        <circle cx="-36" cy="-26" r="3.5" fill="var(--art-sage)" stroke="var(--art-pine)" />
      </g>
      <Sparkle x={58} y={64} size={0.8} />
      <Sparkle x={16} y={196} size={1.1} />
      <Sparkle x={446} y={212} size={1} />
      <Sparkle x={414} y={58} size={0.6} />

      {/* Through the arch */}
      <g clipPath={`url(#${clip})`}>
        {["night", "day", "fog", "dawn"].map((name) => (
          <rect
            key={name}
            x="100"
            y="80"
            width="280"
            height="440"
            fill={`url(#${sky(name)})`}
            className={styles[`${name}Sky`]}
          />
        ))}

        <g className={styles.night} fill="var(--art-sand)">
          {FAINT_STARS.map(([cx, cy], index) => (
            <circle key={cx} cx={cx} cy={cy} r={index % 3 ? 1.1 : 1.8} opacity="0.75" />
          ))}
        </g>
        <g className={styles.moon}>
          <path d="M152 150 a 22 22 0 1 0 16 34 a 18 18 0 1 1 -16 -34 Z" fill="var(--art-sand)" />
        </g>
        <g className={styles.sunRise}>
          <g className={styles.sun}>
            <circle r="46" fill="var(--art-sand)" opacity="0.55" />
            <circle r="29" fill="var(--art-gold)" />
          </g>
        </g>

        {/* Hills, far to near */}
        <path d={FAR_HILLS} fill="var(--art-sage)" opacity="0.75" />
        <path
          d="M100 392 C 150 356 190 352 244 296 C 292 350 330 358 380 384 V520 H100 Z"
          fill="var(--art-sage)"
        />
        <path
          d="M100 420 C 160 384 214 384 262 400 C 310 414 346 404 380 422 V520 H100 Z"
          fill="var(--art-leaf)"
          opacity="0.8"
        />
        <path
          d="M100 462 C 168 430 230 432 290 446 C 330 456 356 452 380 462 V520 H100 Z"
          fill="var(--art-leaf)"
        />
        <g fill="var(--art-pine)" opacity="0.75">
          {[
            [128, 424, 1],
            [142, 428, 0.75],
            [346, 430, 0.9],
            [360, 426, 1.15],
            [326, 396, 0.6],
            [160, 384, 0.6],
            [352, 476, 1.3],
            [122, 474, 1.3],
          ].map(([x, y, s]) => (
            <path
              key={x}
              transform={`translate(${x} ${y}) scale(${s})`}
              d="M0 0 L -8 0 L 0 -26 L 8 0 Z M-1 0 H 1 V 5 H -1 Z"
            />
          ))}
        </g>

        <path d={FAR_HILLS} fill="var(--art-fog-top)" className={styles.fog} />
        <path d={FAR_HILLS} fill="var(--art-night-top)" className={styles.dusk} />

        <path d={PATH} className={styles.trail} />
        <path d={PATH} pathLength="1" className={styles.route} />
        {WAYPOINTS.map(([x, y, scale], index) => (
          <g key={y} transform={`translate(${x} ${y}) scale(${scale})`}>
            <g className={styles.flag} style={delay(index, 260)}>
              <path d="M0 0 V -30" stroke="var(--art-ink)" strokeWidth="2" />
              <path
                d="M0 -30 L 20 -24 L 0 -17 Z"
                fill="var(--art-clay)"
                stroke="var(--art-clay-deep)"
              />
              <circle r="3.5" fill="var(--art-sand)" stroke="var(--art-ink)" />
            </g>
          </g>
        ))}

        <g className={styles.traveller}>
          <path d="M8 -20 L 12 2" stroke="var(--art-sand)" strokeWidth="1.6" />
          <path
            d="M-3 -10 L -5 2 M2 -10 L 4 2"
            stroke="var(--art-ink)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="M-5 -24 Q 0 -28 5 -24 L 5 -8 Q 0 -5 -5 -8 Z" fill="var(--art-clay)" />
          <rect
            x="-10"
            y="-23"
            width="6"
            height="12"
            rx="2.5"
            fill="var(--art-gold)"
            stroke="var(--art-ink)"
            strokeWidth="0.6"
          />
          <path
            d="M3 -20 L 9 -14"
            stroke="var(--art-clay-deep)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cy="-30" r="4.6" fill="var(--art-sand)" />
          <path
            d="M-7.5 -32 H 7.5 M -4 -33 Q 0 -40 4 -33 Z"
            stroke="var(--art-ink)"
            strokeWidth="1.8"
            fill="var(--art-ink)"
          />
        </g>

        {TABS.map(([x, y, rotate], index) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${rotate})`}>
            <g className={styles.tab} style={delay(index, 55)}>
              <rect
                x="-27"
                y="-19"
                width="54"
                height="40"
                rx="3"
                fill="var(--card)"
                stroke="var(--art-pine)"
                strokeWidth="1.2"
              />
              <path d="M-27 -10 H 27" stroke="var(--art-pine)" strokeWidth="1" />
              <circle cx="-22" cy="-14.5" r="1.6" fill="var(--art-clay)" />
              <circle cx="-17" cy="-14.5" r="1.6" fill="var(--art-gold)" />
              {index % 3 === 0 ? (
                <path
                  d="M-20 -3 H 20 V 14 H -20 Z M-4 1 L 6 5.5 L -4 10 Z"
                  fill="var(--art-sand)"
                  stroke="var(--art-sage)"
                />
              ) : (
                <path
                  d="M-20 -2 H 18 M-20 5 H 20 M-20 12 H 4"
                  stroke="var(--art-sage)"
                  strokeWidth="2.4"
                />
              )}
            </g>
          </g>
        ))}

        <g className={styles.night}>
          {CONSTELLATION.slice(1).map(([x, y], index) => {
            const [fromX, fromY] = CONSTELLATION[index]!;
            return (
              <path
                key={x}
                d={`M${fromX} ${fromY} L${x} ${y}`}
                pathLength="1"
                className={cn(styles.starLine, index + 1 < litStars && styles.lit)}
                style={delay(index, 200)}
              />
            );
          })}
          {CONSTELLATION.map(([x, y], index) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <circle r="2.4" fill="var(--art-sage)" />
              <g
                className={cn(styles.star, index < litStars && styles.lit)}
                style={delay(index, 200)}
              >
                <circle r="11" fill="var(--art-gold)" opacity="0.22" />
                <path
                  d="M0 -10 Q 1 -1 10 0 Q 1 1 0 10 Q -1 1 -10 0 Q -1 -1 0 -10 Z"
                  fill="var(--art-gold)"
                />
              </g>
            </g>
          ))}
        </g>

        {/* On the sill */}
        <g stroke="var(--art-ink)" strokeWidth="1.2">
          <rect x="112" y="495" width="70" height="13" rx="2" fill="var(--art-clay)" />
          <rect x="118" y="483" width="58" height="12" rx="2" fill="var(--art-sand)" />
          <rect x="114" y="472" width="54" height="11" rx="2" fill="var(--art-pine)" />
          <path
            d="M124 472 V 483 M158 472 V 483 M126 495 V 508 M168 495 V 508"
            stroke="var(--art-gold)"
          />
          <g fill="none" stroke="var(--art-gold)" strokeWidth="2.4">
            <circle cx="340" cy="462" r="25" />
            <ellipse cx="340" cy="462" rx="25" ry="8" transform="rotate(-22 340 462)" />
            <ellipse cx="340" cy="462" rx="9" ry="25" transform="rotate(18 340 462)" />
            <path d="M340 487 V 500 M326 507 Q 340 494 354 507" />
          </g>
          <circle cx="340" cy="462" r="6" fill="var(--art-clay)" />
        </g>
      </g>

      {/* The arch */}
      <g stroke="var(--art-ink)" strokeWidth="1.4" strokeLinejoin="round">
        <path
          d="M68 220 A172 172 0 0 1 412 220 H 376 A136 136 0 0 0 104 220 Z"
          fill="var(--art-sand)"
        />
        <path
          d="M76 220 A164 164 0 0 1 404 220 H 388 A148 148 0 0 0 92 220 Z"
          fill="var(--art-clay)"
        />
        <path
          d="M98 220 A142 142 0 0 1 382 220 H 376 A136 136 0 0 0 104 220 Z"
          fill="var(--art-pine)"
        />
        {[-67, -45, -23, 23, 45, 67].map((angle) => (
          <path
            key={angle}
            d="M240 56 V 72"
            transform={`rotate(${angle} 240 220)`}
            stroke="var(--art-clay-deep)"
          />
        ))}
        {[0, 308].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <rect x="68" y="232" width="36" height="264" fill="var(--art-sand)" />
            <rect x="77" y="240" width="18" height="248" fill="var(--art-clay)" />
            <rect x="60" y="214" width="52" height="11" fill="var(--art-sand)" />
            <rect x="65" y="225" width="42" height="8" fill="var(--art-clay)" />
            <rect x="62" y="494" width="48" height="18" fill="var(--art-sand)" />
          </g>
        ))}
        <path d="M104 233 V 494 M 376 233 V 494" stroke="var(--art-pine)" strokeWidth="4" />
        <path d="M218 34 H 262 L 255 88 H 225 Z" fill="var(--art-sand)" />
        <path d="M226 40 H 254 L 249 82 H 231 Z" fill="var(--art-clay)" />
        <rect x="44" y="510" width="392" height="14" fill="var(--art-clay)" />
      </g>
    </svg>
  );
}
