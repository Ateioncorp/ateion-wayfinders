"use client";

import { useEffect, useRef, type ComponentProps } from "react";

interface ScrollProgressProps extends ComponentProps<"div"> {
  /**
   * passing: 0 when the top edge enters the screen, 1 when the bottom edge leaves it.
   * pinned: for a tall block with a sticky child; 0 when it sticks, 1 when it lets go.
   */
  mode?: "passing" | "pinned";
  /** Reduced motion: "pinned" jumps between this many still views. "passing" stays at its middle. */
  steps?: number;
}

/** Gives its children the CSS variable --p (0 to 1) as they scroll by. CSS does the rest. */
export function ScrollProgress({ mode = "passing", steps = 1, ...props }: ScrollProgressProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const measure = () => {
      frame = 0;
      const { top, height } = element.getBoundingClientRect();
      const screen = window.innerHeight;
      const raw =
        mode === "pinned"
          ? -top / Math.max(1, height - screen)
          : (screen - top) / (screen + height);
      let p = Math.min(1, Math.max(0, raw));
      if (still.matches) p = mode === "pinned" ? Math.round(p * steps) / steps : 0.5;
      element.style.setProperty("--p", p.toFixed(4));
    };
    const request = () => (frame ||= requestAnimationFrame(measure));

    const observer = new IntersectionObserver(([entry]) => {
      request();
      if (entry?.isIntersecting) window.addEventListener("scroll", request, { passive: true });
      else window.removeEventListener("scroll", request);
    });
    observer.observe(element);
    window.addEventListener("resize", request);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, [mode, steps]);

  return <div ref={ref} {...props} />;
}
