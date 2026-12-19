import { Lock } from "lucide-react";
import type { CSSProperties } from "react";
import { ScrollProgress } from "@/components/shared/ScrollProgress";
import { cn } from "@/lib/utils";
import styles from "./FormatsSection.module.css";

const line = { stroke: "var(--art-ink)", strokeWidth: 1.4, strokeLinejoin: "round" } as const;

const Course = (
  <g {...line}>
    <path
      d="M22 50 V 122 C 52 114 84 116 100 128 C 116 116 148 114 178 122 V 50"
      fill="var(--art-clay-deep)"
    />
    <path d="M100 120 C 82 106 52 104 28 110 V 44 C 52 38 82 40 100 54 Z" fill="var(--card)" />
    <path d="M100 120 C 118 106 148 104 172 110 V 44 C 148 38 118 40 100 54 Z" fill="var(--card)" />
    <path
      d="M40 58 C 56 54 74 56 88 64 M40 70 C 56 66 74 68 88 76 M40 82 C 56 78 74 80 88 88 M112 64 C 126 56 144 54 160 58 M112 76 C 126 68 144 66 160 70"
      fill="none"
      stroke="var(--art-sage)"
      strokeWidth="2.4"
    />
    {[0, 1, 2].map((index) => (
      <path
        key={index}
        className={styles.page}
        style={{ "--n": index } as CSSProperties}
        d="M100 120 C 118 106 148 104 172 110 V 44 C 148 38 118 40 100 54 Z"
        fill={index === 1 ? "var(--art-sand)" : "var(--card)"}
      />
    ))}
  </g>
);

const Documentary = (
  <g {...line}>
    <path
      className={styles.beam}
      d="M96 74 L 200 18 V 138 Z"
      fill="var(--art-snow)"
      stroke="none"
    />
    <rect x="34" y="62" width="52" height="38" rx="4" fill="var(--night)" />
    <rect x="42" y="70" width="20" height="8" rx="2" fill="var(--art-clay)" />
    <path d="M86 70 L 98 64 V 94 L 86 88 Z" fill="var(--premium)" />
    <path d="M60 100 L 40 140 M60 100 L 80 140 M60 100 V 140" strokeWidth="3" />
    {[44, 78].map((cx) => (
      <g key={cx} className={styles.reel}>
        <circle cx={cx} cy="42" r="19" fill="var(--card)" />
        <circle cx={cx} cy="42" r="3.4" fill="var(--art-ink)" />
        {[0, 72, 144, 216, 288].map((angle) => (
          <circle
            key={angle}
            cx={cx}
            cy="31"
            r="4"
            fill="var(--night)"
            transform={`rotate(${angle} ${cx} 42)`}
          />
        ))}
      </g>
    ))}
  </g>
);

const Audiobook = (
  <g {...line}>
    {[0, 1, 2].map((index) => (
      <circle
        key={index}
        className={styles.wave}
        style={{ "--n": index } as CSSProperties}
        cx="100"
        cy="88"
        r="62"
        fill="none"
        stroke="var(--card)"
        strokeWidth="2"
      />
    ))}
    <rect x="64" y="50" width="74" height="86" rx="4" fill="var(--art-clay)" />
    <path d="M74 50 V 136" stroke="var(--art-clay-deep)" />
    <path d="M86 72 H 126 M86 84 H 114" stroke="var(--art-sand)" strokeWidth="4" />
    <path d="M46 94 V 78 A54 54 0 0 1 154 78 V 94" fill="none" strokeWidth="6" />
    <rect x="36" y="84" width="20" height="38" rx="9" fill="var(--night)" />
    <rect x="144" y="84" width="20" height="38" rx="9" fill="var(--night)" />
  </g>
);

const Paper = (
  <g {...line}>
    <path
      d="M50 24 H 128 L 150 46 V 140 H 50 Z"
      fill="var(--premium)"
      transform="rotate(-7 100 82)"
    />
    <path d="M54 18 H 128 L 150 40 V 138 H 54 Z" fill="var(--card)" />
    <path d="M128 18 V 40 H 150" fill="var(--art-sage)" />
    <path d="M66 34 H 114 M66 45 H 106" stroke="var(--art-sage)" strokeWidth="3.4" />
    <path d="M68 62 V 122 H 138" fill="none" strokeWidth="2" />
    <path
      className={styles.curve}
      pathLength="1"
      d="M70 116 C 92 114 94 78 108 86 S 126 74 138 60"
      fill="none"
      stroke="var(--art-clay)"
      strokeWidth="4"
      strokeLinecap="round"
    />
  </g>
);

const Lecture = (
  <g {...line}>
    <rect
      x="30"
      y="16"
      width="140"
      height="82"
      rx="4"
      fill="var(--world-dawn-near)"
      strokeWidth="4"
      stroke="var(--art-sand)"
    />
    <path
      className={styles.curve}
      pathLength="1"
      d="M44 84 C 58 84 60 34 76 34 S 94 84 108 84"
      fill="none"
      stroke="var(--card)"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path d="M120 36 H 156 M120 48 H 148 M120 60 H 152" stroke="var(--art-sage)" strokeWidth="3" />
    <path d="M136 124 V 92 Q 136 82 146 82 Q 157 82 157 92 V 124 Z" fill="var(--art-clay)" />
    <path d="M138 92 L 116 74" stroke="var(--art-clay)" strokeWidth="7" strokeLinecap="round" />
    <circle cx="147" cy="72" r="9" fill="var(--art-skin)" />
    <rect x="126" y="108" width="42" height="26" rx="2" fill="var(--art-clay-deep)" />
    {[0, 1].map((row) => (
      <g key={row} className={styles.audience} style={{ "--n": row } as CSSProperties}>
        {[0, 1, 2, 3, 4, 5].map((seat) => (
          <g key={seat} transform={`translate(${8 + seat * 36 + row * 16} ${140 + row * 14})`}>
            <path
              d="M-13 22 Q -13 6 0 6 Q 13 6 13 22 Z"
              fill={row ? "var(--night)" : "var(--art-ink)"}
              stroke="none"
            />
            <circle r="8" fill={row ? "var(--night)" : "var(--art-ink)"} stroke="none" />
          </g>
        ))}
      </g>
    ))}
  </g>
);

const Article = (
  <g {...line}>
    <path d="M40 14 H 160 V 150 H 40 Z" fill="var(--card)" />
    <rect x="52" y="28" width="62" height="11" fill="var(--art-ink)" stroke="none" />
    <rect x="52" y="48" width="44" height="40" fill="var(--world-day-top)" />
    <circle cx="66" cy="62" r="6" fill="var(--premium)" stroke="none" />
    <path d="M52 88 L 70 70 L 80 80 L 88 72 L 96 80 V 88 Z" fill="var(--art-leaf)" stroke="none" />
    {[50, 60, 70, 80, 98, 108, 118, 128, 138].map((y, index) => (
      <path
        key={y}
        className={styles.written}
        style={{ "--n": index } as CSSProperties}
        pathLength="1"
        d={`M${index < 4 ? 106 : 52} ${y} H ${148 - ((index * 13) % 26)}`}
        stroke="var(--art-sage)"
        strokeWidth="4"
      />
    ))}
  </g>
);

const FORMATS = [
  {
    name: "Courses",
    text: "Build a skill step by step, from a first lesson to a hard problem.",
    art: Course,
    colour: "bg-premium",
  },
  {
    name: "Lectures",
    text: "Sit in on a university classroom, wherever you are.",
    art: Lecture,
    colour: "bg-art-clay",
  },
  {
    name: "Articles",
    text: "One sharp idea in a short read.",
    art: Article,
    colour: "bg-world-day-top",
  },
];

const PREMIUM = [
  { name: "Documentaries", text: "See ideas and the real world come alive.", art: Documentary },
  { name: "Audiobooks", text: "Keep learning while you listen.", art: Audiobook },
  { name: "Research papers", text: "Go straight to the source.", art: Paper },
];

const position = (index: number) => ({ "--i": index }) as CSSProperties;

/** Full-screen cards. Each slides over the last, and its drawing moves with the scroll. */
export function FormatsSection() {
  return (
    <section id="formats" aria-labelledby="formats-title">
      <h2 id="formats-title" className="sr-only">
        What&apos;s inside Wayfinders
      </h2>
      <ScrollProgress mode="pinned" steps={FORMATS.length} className={styles.stack}>
        <ul className={styles.stage}>
          {FORMATS.map(({ name, text, art, colour }, index) => (
            <li key={name} style={position(index)} className={cn(styles.panel, colour)}>
              <div className="mx-auto grid h-full max-w-[88rem] content-center items-center gap-6 px-4 pt-16 pb-8 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:px-12 lg:pt-20">
                <div className={styles.words}>
                  <h3 className="text-[3.5rem] leading-none sm:text-8xl xl:text-[9rem]">{name}</h3>
                  <p className="mt-5 max-w-md text-xl leading-snug font-medium sm:text-3xl">
                    {text}
                  </p>
                  <p className="mt-6 text-lg font-bold">Free with an account</p>
                </div>
                <svg
                  viewBox="0 0 200 170"
                  aria-hidden
                  className="max-h-[46vh] w-full overflow-visible lg:max-h-[68vh]"
                >
                  {art}
                </svg>
              </div>
            </li>
          ))}
          <li
            style={position(FORMATS.length)}
            className={cn(styles.panel, "bg-night text-night-foreground")}
          >
            <div className="mx-auto flex h-full max-w-[88rem] flex-col justify-center gap-8 px-4 pt-16 pb-6 sm:px-6 lg:gap-14 lg:px-12 lg:pt-20">
              <div className={styles.words}>
                <h3 className="text-5xl leading-none sm:text-7xl xl:text-8xl">
                  Later, with Premium
                </h3>
                <p className="mt-4 max-w-xl text-lg text-night-muted sm:text-2xl">
                  These are not open yet. Courses, search and your library stay free.
                </p>
              </div>
              <ul className="grid gap-4 sm:grid-cols-3 sm:gap-6">
                {PREMIUM.map(({ name, text, art }, index) => (
                  <li
                    key={name}
                    style={{ "--n": index } as CSSProperties}
                    className={cn(
                      styles.premium,
                      "grid grid-cols-[6rem_1fr] items-center gap-4 sm:block",
                    )}
                  >
                    <svg
                      viewBox="0 0 200 160"
                      aria-hidden
                      className="w-full rounded-xl bg-art-night-low sm:max-h-[34vh]"
                    >
                      {art}
                    </svg>
                    <div className="sm:mt-4">
                      <h4 className="flex items-center gap-2.5 font-display text-2xl sm:text-3xl">
                        <Lock aria-hidden className="size-5 shrink-0 text-premium" />
                        {name}
                      </h4>
                      <p className="mt-1 text-night-muted sm:text-lg">{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        </ul>
      </ScrollProgress>
    </section>
  );
}
