import type { CSSProperties } from "react";
import { ScrollProgress } from "@/components/shared/ScrollProgress";
import styles from "./StandardsSection.module.css";

const STATEMENT =
  "An algorithm asks, what will keep you watching? Wayfinders asks, what is worth your time?";

const FACTS = [
  {
    label: "Who",
    value: "The creator, credited",
    why: "Every resource names the person who made it, and opens where they published it.",
  },
  {
    label: "Level",
    value: "Beginner or expert",
    why: "So you know whether it suits you before you start.",
  },
  {
    label: "Before",
    value: "What to learn first",
    why: "If something needs groundwork, we say so and point to it.",
  },
  {
    label: "After",
    value: "A logical next step",
    why: "Learning pathways give you a place to start and somewhere to go from there.",
  },
];

/** A promise that lights up word by word, then what each resource tells you. */
export function StandardsSection() {
  const words = STATEMENT.split(" ");
  return (
    <section
      id="standards"
      aria-labelledby="standards-title"
      className="overflow-x-clip bg-background"
    >
      <ScrollProgress
        mode="pinned"
        className={styles.statement}
        style={{ "--count": words.length } as CSSProperties}
      >
        <div className="sticky top-0 mx-auto flex h-dvh max-w-[88rem] items-center px-4 sm:px-6 lg:px-12">
          <h2 id="standards-title" className="text-4xl leading-[1.12] sm:text-6xl xl:text-8xl">
            {words.map((word, index) => (
              <span key={index} className={styles.word} style={{ "--i": index } as CSSProperties}>
                {word}{" "}
              </span>
            ))}
          </h2>
        </div>
      </ScrollProgress>

      <ScrollProgress className="px-4 pb-24 sm:px-6 lg:px-12 lg:pb-36">
        <article className={styles.ticket}>
          <header className="flex flex-wrap items-end justify-between gap-6 bg-world-dusk-mid px-6 py-8 text-night-foreground sm:px-10 sm:py-12">
            <div>
              <h3 className="max-w-3xl text-4xl leading-none sm:text-6xl">
                What each one tells you before you open it
              </h3>
            </div>
            <p aria-hidden className={styles.stamp}>
              Picked by people
            </p>
          </header>
          <dl className="px-6 py-4 sm:px-10">
            {FACTS.map(({ label, value, why }, index) => (
              <div key={label} className={styles.fact} style={{ "--i": index } as CSSProperties}>
                <dt className="text-lg text-muted-foreground">{label}</dt>
                <dd className="text-xl font-bold sm:text-2xl">{value}</dd>
                <dd className="text-lg text-muted-foreground">{why}</dd>
              </div>
            ))}
          </dl>
        </article>
      </ScrollProgress>
    </section>
  );
}
