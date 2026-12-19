import type { CSSProperties } from "react";
import { ScrollProgress } from "@/components/shared/ScrollProgress";
import styles from "./DiscoverSection.module.css";

/** The brief's own examples of one field leading to another. */
const TRIPS = [
  {
    from: "filmmaking",
    to: "neuroscience",
    thread: "M0 120 C 220 -60 330 300 520 140 S 780 -40 1000 120",
  },
  {
    from: "computer science",
    to: "behavioural economics",
    thread: "M0 120 C 160 320 320 -80 500 110 S 820 300 1000 120",
  },
  {
    from: "commerce",
    to: "programming",
    thread: "M0 120 C 120 -40 260 -20 360 120 S 560 320 640 120 S 860 -60 1000 120",
  },
];

/** A thread runs from what you came for to something you did not expect. */
export function DiscoverSection() {
  return (
    <section id="wander" aria-labelledby="wander-title">
      <ScrollProgress mode="pinned" steps={TRIPS.length * 2} className={styles.wander}>
        <div className={styles.stage}>
          <div className="mx-auto flex h-full max-w-[88rem] flex-col px-4 pt-24 pb-10 sm:px-6 lg:px-12 lg:pt-32">
            <h2 id="wander-title" className="max-w-3xl text-3xl leading-tight sm:text-5xl">
              Discover what you didn&apos;t know you&apos;d love.
            </h2>
            <ul className="relative flex-1">
              {TRIPS.map(({ from, to, thread }, index) => (
                <li key={from} className={styles.trip} style={{ "--i": index } as CSSProperties}>
                  <p className="text-4xl leading-none sm:text-7xl xl:text-8xl">
                    <span className="block font-sans text-xl font-semibold sm:text-2xl">
                      Start with
                    </span>
                    <span className="font-display">{from}</span>
                  </p>
                  <svg viewBox="-12 -20 1024 290" aria-hidden className="w-full overflow-visible">
                    <path d={thread} className={styles.faint} />
                    <path d={thread} pathLength="1" className={styles.thread} />
                    <circle cx="0" cy="120" r="11" fill="var(--night)" />
                    <circle cx="1000" cy="120" r="18" className={styles.end} />
                  </svg>
                  <p className={styles.to}>
                    <span className="block font-sans text-xl font-semibold sm:text-2xl">
                      and you might end up in
                    </span>
                    <span className="font-display text-4xl leading-none sm:text-7xl xl:text-8xl">
                      {to}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </ScrollProgress>
    </section>
  );
}
