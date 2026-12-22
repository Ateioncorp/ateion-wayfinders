import { useCallback, useEffect, useRef, useState } from "react";
import { ACTS, actAt, actVisibility, progressOf, stillAt, type ActId } from "../story/timeline";

/**
 * Follows the scroll through the story: fades each act's words in and out, and says which act the
 * picture should show. Only the act is React state; the fades are written straight to the page.
 */
export const useStory = () => {
  const section = useRef<HTMLElement>(null);
  const [act, setAct] = useState<ActId>("curious");

  useEffect(() => {
    const root = section.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const texts = new Map(
      ACTS.map(({ id }) => [id, root.querySelector<HTMLElement>(`[data-act="${id}"]`)!]),
    );
    let frame = 0;

    const measure = () => {
      frame = 0;
      const { top, height } = root.getBoundingClientRect();
      const raw = progressOf(top, height, window.innerHeight);
      const p = still.matches ? stillAt(raw) : raw;
      root.style.setProperty("--p", raw.toFixed(4));
      const current = actAt(p).id;
      for (const { id, show } of ACTS) {
        const visible = still.matches ? Number(current === id) : actVisibility(show, p);
        const text = texts.get(id)!;
        text.style.setProperty("--v", visible.toFixed(3));
        text.style.pointerEvents = visible > 0.5 ? "auto" : "none";
      }
      setAct(current); // React ignores this while the act stays the same
    };
    const request = () => (frame ||= requestAnimationFrame(measure));

    const observer = new IntersectionObserver(([entry]) => {
      request();
      if (entry?.isIntersecting) window.addEventListener("scroll", request, { passive: true });
      else window.removeEventListener("scroll", request);
    });
    observer.observe(root);
    window.addEventListener("resize", request);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);

  const goTo = useCallback((id: ActId) => {
    const root = section.current!;
    const { focus } = ACTS.find((item) => item.id === id)!;
    const top = root.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + focus * (root.offsetHeight - window.innerHeight) });
  }, []);

  return { section, act, goTo };
};
