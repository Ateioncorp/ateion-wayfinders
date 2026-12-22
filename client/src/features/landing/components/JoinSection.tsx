import Link from "next/link";
import { ScrollProgress } from "@/components/shared/ScrollProgress";
import { buttonVariants } from "@/components/ui/button";
import styles from "./JoinSection.module.css";

const COLOURS = ["--art-clay", "--art-leaf", "--premium", "--art-night-low", "--art-sage", "--art-clay-deep", "--art-pine", "--world-dusk-mid"]; // prettier-ignore

/** A row of book spines along the bottom: the same for every visit, no two side by side alike. */
const spines = (row: number, base: number, tall: number) => {
  const books = [];
  for (let x = -20, index = 0; x < 1460; index++) {
    const width = 34 + ((index * 37 + row * 11) % 30);
    const height = tall * (0.55 + ((index * 53 + row * 29) % 45) / 100);
    const lean = index % 7 === 3 ? -8 : 0;
    books.push({ x, width, height, lean, colour: COLOURS[(index * 3 + row) % COLOURS.length]! });
    x += width + (lean ? 14 : 3);
  }
  return books.map(({ x, width, height, lean, colour }) => (
    <g key={x} transform={`rotate(${lean} ${x + width} ${base})`}>
      <rect
        x={x}
        y={base - height}
        width={width}
        height={height + 400}
        rx="3"
        fill={`var(${colour})`}
      />
      <path
        d={`M${x + 6} ${base - height + 14} H ${x + width - 6} M${x + 6} ${base - height + 24} H ${x + width - 6}`}
        stroke="var(--art-snow)"
        strokeWidth="3"
        opacity="0.7"
      />
    </g>
  ));
};

/** The last page: stacks of books rise as you reach the end, under a reading lamp's glow. */
export function JoinSection() {
  return (
    <ScrollProgress className={styles.finale}>
      <div aria-hidden className={styles.glow} />
      <div className="relative z-10 px-4 text-center">
        <h2 className="mx-auto max-w-5xl text-5xl leading-none sm:text-7xl xl:text-[6.5rem]">
          The world has more to teach you.
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-lg font-medium sm:text-xl">
          Bring your questions. We&apos;ll bring the best of what the web has to teach.
        </p>
        <Link href="/register" className={buttonVariants({ className: "mt-9 h-14 px-8 text-lg" })}>
          Create a free account
        </Link>
      </div>
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden
        className={styles.books}
      >
        <g className={styles.far} opacity="0.55">
          {spines(0, 250, 190)}
        </g>
        <g className={styles.mid} opacity="0.8">
          {spines(1, 320, 170)}
        </g>
        <g className={styles.near} stroke="var(--art-ink)" strokeWidth="1.5">
          {spines(2, 400, 150)}
        </g>
      </svg>
    </ScrollProgress>
  );
}
