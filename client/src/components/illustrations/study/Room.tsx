import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import styles from "../StudyScene.module.css";
import { WallClock } from "./WallClock";

const ink = { stroke: "var(--art-ink)", strokeWidth: 1.6, strokeLinejoin: "round" } as const;
const delay = (index: number, step: number) =>
  ({ "--delay": `${index * step}ms`, "--i": index }) as CSSProperties;

/** Room on the lower shelf for books the learner keeps. */
export const SHELF_SLOTS = 8;
const BOOKS = ["--art-clay", "--art-leaf", "--premium", "--art-night-low", "--art-sage", "--art-clay-deep", "--art-pine", "--world-dusk-mid"]; // prettier-ignore

/** Points along the string of lights: two sagging curves. */
const BULBS = Array.from({ length: 15 }, (_, index) => {
  const t = (index + 0.5) / 15;
  const half = t < 0.5 ? 0 : 1;
  const u = (t - half * 0.5) * 2;
  const [x0, x1, cy] = half ? [500, 1010, 112] : [-10, 500, 112];
  const x = (1 - u) ** 2 * x0 + 2 * (1 - u) * u * ((x0 + x1) / 2) + u ** 2 * x1;
  const y = (1 - u) ** 2 * 46 + 2 * (1 - u) * u * cy + u ** 2 * 46;
  return { x, y, colour: ["--premium", "--art-clay", "--art-sage", "--art-snow"][index % 4]! };
});

/** The wall: lights, shelf, clock and poster. Moves least with the pointer. */
export function Wall({ saved, time }: { saved: number; time?: number }) {
  return (
    <g className={styles.wall}>
      <path
        d="M-10 46 Q 245 112 500 46 Q 755 112 1010 46"
        fill="none"
        stroke="var(--art-ink)"
        strokeWidth="2"
        opacity="0.7"
      />
      {BULBS.map(({ x, y, colour }, index) => (
        <g
          key={x}
          transform={`translate(${x} ${y})`}
          className={styles.bulbLight}
          style={delay(index, 230)}
        >
          <circle cy="14" r="20" fill={`var(${colour})`} className={styles.halo} />
          <rect x="-4" y="-2" width="8" height="7" rx="1.5" fill="var(--art-pine)" />
          <path
            d="M0 5 C -8 10 -7 24 0 26 C 7 24 8 10 0 5 Z"
            fill={`var(${colour})`}
            stroke="var(--art-ink)"
            strokeWidth="1.2"
          />
        </g>
      ))}

      {/* Shelf */}
      <g {...ink}>
        {[222, 344].map((y) => (
          <g key={y}>
            <rect x="34" y={y} width="206" height="11" rx="2" fill="var(--art-wood)" />
            <path
              d={`M56 ${y + 11} l 0 18 l 18 -18 Z M200 ${y + 11} l 18 0 l 0 18 Z`}
              fill="var(--art-wood-deep)"
            />
          </g>
        ))}
        {(
          [
            [44, 150, 24, 72, "--art-pine"],
            [70, 160, 20, 62, "--art-clay"],
            [92, 146, 26, 76, "--art-night-low"],
            [120, 166, 18, 56, "--premium"],
          ] as const
        ).map(([x, y, w, h, colour]) => (
          <g key={x}>
            <rect x={x} y={y} width={w} height={h} rx="2" fill={`var(${colour})`} />
            <path
              d={`M${x + 4} ${y + 10} H ${x + w - 4} M${x + 4} ${y + h - 12} H ${x + w - 4}`}
              stroke="var(--art-snow)"
              strokeWidth="2"
            />
          </g>
        ))}
        <rect
          x="140"
          y="170"
          width="22"
          height="58"
          rx="2"
          fill="var(--art-sage)"
          transform="rotate(16 162 222)"
        />
        {/* Trophy: first course finished */}
        <path
          d="M178 196 h 22 v 6 a 11 11 0 0 1 -22 0 Z M186 213 h 6 v 7 h 6 v 3 h -18 v -3 h 6 Z"
          fill="var(--art-gold)"
        />
        {/* Plant with a trailing vine */}
        <path d="M206 222 L 202 194 H 234 L 230 222 Z" fill="var(--art-clay)" />
        <g
          className={styles.vine}
          fill="var(--art-leaf)"
          stroke="var(--art-pine)"
          strokeWidth="1.2"
        >
          <path
            d="M226 200 C 248 240 238 290 250 330"
            fill="none"
            stroke="var(--art-pine)"
            strokeWidth="2"
          />
          {[
            [240, 230, 30],
            [236, 262, -30],
            [246, 292, 40],
            [244, 320, -20],
          ].map(([x, y, r]) => (
            <path
              key={y}
              d="M0 0 C 6 -10 18 -10 22 -2 C 14 6 4 6 0 0 Z"
              transform={`translate(${x} ${y}) rotate(${r})`}
            />
          ))}
          <path d="M218 196 C 206 170 214 160 222 158 C 228 172 226 186 218 196 Z" />
          <path d="M218 196 C 230 172 244 172 248 176 C 242 190 230 196 218 196 Z" />
        </g>
        {/* Always on the lower shelf: a globe, and a pencil pot on two flat books */}
        <g>
          <path d="M64 330 V 338 M52 341 H 76" strokeWidth="4" strokeLinecap="round" />
          <circle cx="64" cy="310" r="19" fill="var(--world-day-top)" />
          <path
            d="M50 303 q 8 -9 15 -3 q 1 8 -7 9 q -6 1 -8 -6 Z M66 314 q 9 -5 14 0 q -2 9 -9 11 q -6 -4 -5 -11 Z"
            fill="var(--art-leaf)"
            strokeWidth="1"
          />
          <path
            d="M56 288 A 23 23 0 0 1 74 331"
            fill="none"
            stroke="var(--art-gold)"
            strokeWidth="3"
          />
          <rect x="90" y="332" width="40" height="12" rx="2" fill="var(--art-clay-deep)" />
          <rect x="93" y="321" width="34" height="11" rx="2" fill="var(--art-sage)" />
          <path d="M104 302 L 100 284 M110 302 V 280 M116 302 L 121 286" strokeWidth="5" />
          <path d="M104 302 L 100 284" stroke="var(--premium)" strokeWidth="3" />
          <path d="M110 302 V 280" stroke="var(--art-clay)" strokeWidth="3" />
          <path d="M116 302 L 121 286" stroke="var(--world-day-top)" strokeWidth="3" />
          <path d="M100 299 H 120 L 118 321 H 102 Z" fill="var(--art-night-low)" />
        </g>
        {/* Kept books fly in from the screen and line up beside them */}
        {Array.from({ length: SHELF_SLOTS }, (_, index) => {
          const x = 135 + index * 13;
          const h = 54 + ((index * 17) % 26);
          return (
            <g
              key={x}
              className={cn(styles.kept, index < saved && styles.on)}
              style={delay(index, 110)}
            >
              <rect x={x} y={344 - h} width="12" height={h} rx="2" fill={`var(${BOOKS[index]})`} />
              <path
                d={`M${x + 3} ${354 - h} H ${x + 9} M${x + 3} 334 H ${x + 9}`}
                stroke="var(--art-snow)"
                strokeWidth="2"
              />
            </g>
          );
        })}
      </g>

      <WallClock time={time} />

      {/* Poster */}
      <g transform="translate(468 70) rotate(-3)">
        <rect width="104" height="104" rx="4" fill="var(--art-pine)" {...ink} />
        <rect
          x="7"
          y="7"
          width="90"
          height="90"
          fill="none"
          stroke="var(--art-gold)"
          strokeWidth="1.4"
        />
        <text
          x="52"
          y="42"
          textAnchor="middle"
          fill="var(--art-snow)"
          fontFamily="var(--font-gloock), serif"
          fontSize="18"
        >
          Keep
        </text>
        <text
          x="52"
          y="62"
          textAnchor="middle"
          fill="var(--art-snow)"
          fontFamily="var(--font-gloock), serif"
          fontSize="18"
        >
          asking
        </text>
        <text
          x="52"
          y="85"
          textAnchor="middle"
          fill="var(--art-gold)"
          fontFamily="var(--font-gloock), serif"
          fontSize="22"
        >
          why.
        </text>
      </g>
    </g>
  );
}

/** The desk and everything on it, in front of the learner. */
export function Desk({ id }: { id: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-cone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--premium)" stopOpacity="0.6" />
          <stop offset="1" stopColor="var(--premium)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-beam`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="var(--art-snow)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--art-snow)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* What is on the laptop floats up beside it */}
      <path
        d="M500 454 L 532 462 L 584 432 L 584 120 Z"
        fill={`url(#${id}-beam)`}
        className={styles.beam}
      />
      <path
        d="M628 506 L 694 500 L 790 576 L 520 576 Z"
        fill={`url(#${id}-cone)`}
        className={styles.cone}
      />

      {/* The desk ends on the left, with a leg, so it stands in the room */}
      <rect x="48" y="602" width="34" height="130" fill="var(--art-wood-deep)" {...ink} />
      <rect x="82" y="602" width="14" height="130" fill="var(--art-ink)" opacity="0.25" />
      <path
        d="M30 588 Q 30 574 44 574 H 1010 V 602 H 44 Q 30 602 30 588 Z"
        fill="var(--art-wood)"
        {...ink}
      />
      <path d="M44 579 H 1000" stroke="var(--art-snow)" strokeWidth="2" opacity="0.35" />
      <rect x="96" y="602" width="914" height="130" fill="var(--art-wood-deep)" {...ink} />
      {[90, 640].map((x) => (
        <g key={x} {...ink}>
          <rect
            x={x}
            y="624"
            width="260"
            height="70"
            rx="8"
            fill="var(--art-wood)"
            opacity="0.55"
          />
          <rect x={x + 106} y="652" width="48" height="10" rx="5" fill="var(--art-gold)" />
        </g>
      ))}

      {/* Laptop, its back to us, covered in stickers */}
      <g {...ink}>
        <rect x="330" y="452" width="200" height="132" rx="12" fill="var(--art-silver)" />
        <path
          d="M340 453 H 520"
          stroke="var(--art-snow)"
          strokeWidth="3"
          className={styles.lidGlow}
        />
        <g transform="translate(372 500)">
          <circle r="18" fill="var(--night)" />
          <path
            d="M0 -12 L 3 -3 L 12 0 L 3 3 L 0 12 L -3 3 L -12 0 L -3 -3 Z"
            fill="var(--art-gold)"
            strokeWidth="1"
          />
        </g>
        <g transform="translate(480 532) rotate(10)">
          <rect x="-18" y="-14" width="36" height="28" rx="7" fill="var(--art-clay)" />
          <text
            y="8"
            textAnchor="middle"
            fill="var(--art-snow)"
            stroke="none"
            fontFamily="var(--font-gloock), serif"
            fontSize="22"
          >
            ?
          </text>
        </g>
        <path
          d="M430 488 l 4 9 l 10 1 l -7 7 l 2 10 l -9 -5 l -9 5 l 2 -10 l -7 -7 l 10 -1 Z"
          fill="var(--premium)"
        />
        <rect
          x="372"
          y="540"
          width="44"
          height="18"
          rx="9"
          fill="var(--art-leaf)"
          transform="rotate(-6 394 549)"
        />
        <path d="M306 584 H 554 L 546 594 H 314 Z" fill="var(--art-silver)" />
      </g>

      {/* Phone on a stand */}
      <g className={styles.phone} {...ink}>
        <path d="M570 578 L 586 562 H 614 L 626 578 Z" fill="var(--art-steel)" />
        <rect x="578" y="506" width="40" height="66" rx="7" fill="var(--art-steel)" />
        <rect
          x="582"
          y="512"
          width="32"
          height="54"
          rx="4"
          fill="var(--art-night-low)"
          className={styles.phoneScreen}
        />
        <g className={styles.pings}>
          <circle cx="616" cy="508" r="10" fill="var(--destructive)" />
          <text
            x="616"
            y="512"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="var(--art-snow)"
            stroke="none"
          >
            99
          </text>
        </g>
      </g>

      {/* Lamp */}
      <g {...ink}>
        <ellipse cx="706" cy="580" rx="36" ry="9" fill="var(--art-pine)" />
        <path
          d="M706 578 L 736 512 L 684 486"
          fill="none"
          stroke="var(--art-pine)"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <circle cx="736" cy="512" r="7" fill="var(--art-gold)" />
        <g transform="translate(668 490) rotate(28)">
          <path d="M-22 -16 H 20 L 34 16 H -36 Z" fill="var(--art-gold)" />
          <circle cy="18" r="8" fill="var(--art-snow)" className={styles.bulb} />
        </g>
      </g>

      {/* Mug */}
      <g {...ink}>
        <g
          fill="none"
          stroke="var(--art-silver)"
          strokeWidth="3.4"
          strokeLinecap="round"
          className={styles.steam}
        >
          <path d="M776 528 C 768 514 786 504 778 490" />
          <path d="M792 530 C 784 516 802 506 794 492" style={delay(1, 600)} />
        </g>
        <path
          d="M764 536 H 806 V 568 Q 806 578 796 578 H 774 Q 764 578 764 568 Z"
          fill="var(--card)"
        />
        <path d="M806 544 Q 824 552 806 566" fill="none" strokeWidth="5" stroke="var(--art-ink)" />
        <path d="M764 548 H 806" stroke="var(--art-clay)" strokeWidth="6" />
      </g>

      {/* Books with a cat asleep on top */}
      <g {...ink}>
        <rect x="838" y="556" width="134" height="20" rx="3" fill="var(--art-clay)" />
        <rect x="848" y="538" width="114" height="18" rx="3" fill="var(--art-leaf)" />
        <rect x="842" y="522" width="122" height="16" rx="3" fill="var(--art-night-low)" />
        <path
          d="M846 566 H 966 M856 547 H 954 M850 530 H 958"
          stroke="var(--art-snow)"
          strokeWidth="1.5"
          opacity="0.6"
        />
      </g>
      <g className={styles.cat} {...ink}>
        <path
          d="M956 506 C 994 504 998 468 976 458"
          fill="none"
          stroke="var(--art-ink)"
          strokeWidth="13"
          strokeLinecap="round"
          className={styles.tail}
        />
        <path
          d="M956 506 C 994 504 998 468 976 458"
          fill="none"
          stroke="var(--art-cat)"
          strokeWidth="10"
          strokeLinecap="round"
          className={styles.tail}
        />
        <g className={styles.catBody}>
          <ellipse cx="908" cy="500" rx="54" ry="24" fill="var(--art-cat)" />
          <path
            d="M904 478 q 6 10 0 20 M922 478 q 6 10 0 20 M940 482 q 5 8 0 16"
            fill="none"
            stroke="var(--art-cat-deep)"
            strokeWidth="3"
          />
        </g>
        <g className={styles.catHead}>
          <path
            d="M842 482 L 838 456 L 858 472 Z M866 472 L 880 452 L 882 478 Z"
            fill="var(--art-cat)"
          />
          <path
            d="M844 476 L 842 464 L 852 472 Z M870 472 L 877 462 L 877 476 Z"
            fill="var(--art-blush)"
            strokeWidth="0"
          />
          <circle cx="860" cy="492" r="23" fill="var(--art-cat)" />
          <path
            d="M846 492 q 5 4 10 0 M864 492 q 5 4 10 0"
            fill="none"
            strokeWidth="2.2"
            strokeLinecap="round"
            className={styles.catAsleep}
          />
          <g className={styles.catAwake}>
            <circle cx="851" cy="490" r="5.5" fill="var(--premium)" />
            <circle cx="869" cy="490" r="5.5" fill="var(--premium)" />
            <path d="M851 486 V 494 M869 486 V 494" strokeWidth="2" />
          </g>
          <path d="M857 500 h 6 l -3 4 Z" fill="var(--art-blush)" strokeWidth="1" />
          <path
            d="M840 500 L 822 496 M840 504 L 822 506 M880 500 L 898 496 M880 504 L 898 506"
            strokeWidth="1"
          />
        </g>
        <ellipse cx="866" cy="518" rx="12" ry="7" fill="var(--art-cat)" />
        <ellipse cx="886" cy="520" rx="12" ry="7" fill="var(--art-cat)" />
        <g
          className={styles.zzz}
          fill="var(--art-ink)"
          stroke="none"
          fontFamily="var(--font-gloock), serif"
        >
          <text x="884" y="456" fontSize="18" style={delay(0, 0)}>
            z
          </text>
          <text x="898" y="440" fontSize="14" style={delay(1, 700)}>
            z
          </text>
          <text x="910" y="426" fontSize="11" style={delay(2, 700)}>
            z
          </text>
        </g>
      </g>
    </g>
  );
}
