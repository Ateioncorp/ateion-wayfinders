import Link from "next/link";
import { ScrollProgress } from "@/components/shared/ScrollProgress";
import { buttonVariants } from "@/components/ui/button";
import styles from "./JoinSection.module.css";

/** The next morning: the sun comes up behind the hills as you reach the end. */
export function JoinSection() {
  return (
    <ScrollProgress className={styles.finale}>
      <div aria-hidden className={styles.sun} />
      <div className="relative z-10 px-4 text-center">
        <h2 className="mx-auto max-w-5xl text-5xl leading-none sm:text-7xl xl:text-[6.5rem]">
          The world has more to teach you.
        </h2>
        <Link href="/register" className={buttonVariants({ className: "mt-9 h-14 px-8 text-lg" })}>
          Create a free account
        </Link>
      </div>
      <svg viewBox="0 0 1440 420" preserveAspectRatio="none" aria-hidden className={styles.hills}>
        <path
          className={styles.far}
          d="M0 210 L 130 120 L 240 190 L 400 60 L 560 190 L 690 130 L 850 220 L 1010 70 L 1170 190 L 1290 120 L 1440 200 V 640 H 0 Z"
          fill="var(--world-dawn-far)"
        />
        <path
          className={styles.mid}
          d="M0 250 C 200 170 380 190 560 240 S 960 290 1140 220 S 1360 190 1440 220 V 640 H 0 Z"
          fill="var(--world-day-near)"
        />
        <path
          className={styles.near}
          d="M0 330 C 260 270 480 290 720 330 S 1240 360 1440 300 V 640 H 0 Z"
          fill="var(--world-dawn-near)"
        />
      </svg>
    </ScrollProgress>
  );
}
