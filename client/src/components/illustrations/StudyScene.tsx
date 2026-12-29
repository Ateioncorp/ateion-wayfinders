"use client";

import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Desk, SHELF_SLOTS, Wall } from "./study/Room";
import { ScreenWindow } from "./study/ScreenWindow";
import { Student } from "./study/Student";
import styles from "./StudyScene.module.css";

export { SHELF_SLOTS };

/** The moments of a learner's evening, in order. */
export type Chapter = "curious" | "question" | "storm" | "path" | "wayfinders" | "library";

const POSE: Record<Chapter, "work" | "think" | "despair" | "cheer" | "relax"> = {
  curious: "work",
  question: "think",
  storm: "despair",
  path: "cheer",
  wayfinders: "work",
  library: "relax",
};

/** Confetti for the moment the path appears: where each piece flies, in % of the scene's width. */
const CONFETTI = Array.from({ length: 22 }, (_, index) => {
  const angle = (index / 22) * Math.PI * 2 + (index % 3) * 0.3;
  const reach = 14 + ((index * 7) % 12);
  return {
    "--dx": `${(Math.cos(angle) * reach).toFixed(2)}cqw`,
    "--dy": `${(Math.sin(angle) * reach - 4).toFixed(2)}cqw`,
    "--spin": `${(index % 2 ? 1 : -1) * (180 + index * 40)}deg`,
    "--delay": `${(index % 5) * 40}ms`,
    "--colour": `var(${["--premium", "--art-clay", "--art-sage", "--art-night-low", "--world-dusk-mid"][index % 5]})`,
  } as CSSProperties;
});

interface StudySceneProps {
  chapter: Chapter;
  /** Shown in the thought bubble and typed into the search. */
  question?: string;
  /** Books the learner has kept, 0 to SHELF_SLOTS. */
  saved?: number;
  /** Seconds of the day on the wall clock. Left out, it shows the reader's own time. */
  time?: number;
  className?: string;
  /** Things to click, laid over the picture. Use cqw units: the scene is the container. */
  children?: ReactNode;
}

/**
 * A learner at their desk on one evening. Decorative: the words beside it carry the meaning.
 * The eyes and the layers follow the pointer; everything else is CSS, in the module file.
 */
export function StudyScene({
  chapter,
  question = "Why do we dream?",
  saved = 0,
  time,
  className,
  children,
}: StudySceneProps) {
  const id = useId().replace(/:/g, "");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = root.current!;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      const box = scene.getBoundingClientRect();
      const mx = (x - (box.left + box.width / 2)) / (box.width / 2);
      const my = (y - (box.top + box.height * 0.4)) / (box.height / 2);
      scene.style.setProperty("--mx", Math.max(-1, Math.min(1, mx)).toFixed(3));
      scene.style.setProperty("--my", Math.max(-1, Math.min(1, my)).toFixed(3));
    };
    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      frame ||= requestAnimationFrame(apply);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={root}
      data-chapter={chapter}
      data-pose={POSE[chapter]}
      className={cn(styles.scene, className)}
    >
      <div className={styles.camera}>
        <div className={styles.shake}>
          <svg viewBox="0 0 1000 720" aria-hidden focusable="false" className={styles.art}>
            <g className={styles.layerBack}>
              <Wall saved={saved} time={time} />
            </g>
            <g className={styles.layerMid}>
              <Student id={id} />
            </g>
            <g className={styles.layerFront}>
              <Desk id={id} />
            </g>
          </svg>

          <div aria-hidden className={styles.windowSpot}>
            <div className={styles.windowTilt}>
              <ScreenWindow chapter={chapter} question={question} saved={saved} />
            </div>
          </div>

          <div aria-hidden className={styles.bubble}>
            <span className={styles.bubbleText}>{question}</span>
            <span className={styles.dotBig} />
            <span className={styles.dotSmall} />
          </div>

          <div aria-hidden className={styles.confetti}>
            {CONFETTI.map((style, index) => (
              <span key={index} style={style} />
            ))}
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
