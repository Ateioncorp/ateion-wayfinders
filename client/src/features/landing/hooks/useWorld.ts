import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { createTokens } from "../world/palette";
import { ACTS, actAt, actVisibility, stillAt, stormAt, type ActId } from "../world/timeline";
import { TAB_COUNT } from "../world/tabs";
import { World } from "../world/world";

/** Sharp on good screens, without asking a 4K display for eight million pixels a frame. */
const MAX_PIXELS = 3_600_000;

/**
 * Runs the world: reads the scroll position, draws frames while the section is on screen, and
 * fades each act's text. Only things the page must re-render for are kept in React state.
 */
export const useWorld = () => {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const progress = useRef(0);
  const [act, setAct] = useState<ActId>("dawn");
  const [openTabs, setOpenTabs] = useState(TAB_COUNT);
  const [ownStars, setOwnStars] = useState(0);

  useEffect(() => {
    const root = section.current!;
    const surface = canvas.current!;
    const ctx = surface.getContext("2d");
    if (!ctx) return; // the text still tells the story
    const style = getComputedStyle(document.documentElement);
    const scene = new World(
      ctx,
      createTokens((name) => style.getPropertyValue(`--${name}`)),
      {
        display: style.getPropertyValue("--font-gloock") || "serif",
        text: style.getPropertyValue("--font-hanken") || "sans-serif",
      },
    );
    world.current = scene;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const texts = new Map(
      ACTS.map(({ id }) => [id, root.querySelector<HTMLElement>(`[data-act="${id}"]`)!]),
    );
    let frame = 0;
    let last = 0;
    let time = 0;
    let shown = -1;

    const scrolled = () => {
      const { top, height } = root.getBoundingClientRect();
      return Math.min(1, Math.max(0, -top / Math.max(1, height - window.innerHeight)));
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      const target = scrolled();
      if (still.matches) {
        shown = stillAt(target);
        time = 3;
      } else {
        // The first frame jumps to place; later ones glide, which smooths a notched mouse wheel.
        shown = shown < 0 ? target : shown + (target - shown) * (1 - Math.exp(-dt * 9));
        time += dt;
      }
      progress.current = shown;

      const { clientWidth: w, clientHeight: h } = surface;
      const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (w * h || 1)));
      const width = Math.round(w * ratio);
      const height = Math.round(h * ratio);
      if (surface.width !== width || surface.height !== height) {
        surface.width = width;
        surface.height = height;
      }
      scene.render(w, h, ratio, shown, time, still.matches ? 0 : dt, pointer.current);

      for (const { id, show } of ACTS) {
        const text = texts.get(id)!;
        const visible = still.matches
          ? Number(actAt(target).id === id)
          : actVisibility(show, shown);
        text.style.setProperty("--v", visible.toFixed(3));
        text.style.pointerEvents = visible > 0.5 ? "auto" : "none";
      }
      setAct(actAt(shown).id); // React ignores this while the act stays the same
      frame = requestAnimationFrame(draw);
    };

    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry?.isIntersecting) frame = requestAnimationFrame(draw);
    });
    observer.observe(root);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const goTo = useCallback((id: ActId) => {
    const root = section.current!;
    const { focus } = ACTS.find((item) => item.id === id)!;
    const top = root.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + focus * (root.offsetHeight - window.innerHeight) });
  }, []);

  const locate = (event: MouseEvent) => {
    const box = canvas.current!.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const onPointerMove = (event: PointerEvent) => {
    pointer.current = locate(event);
  };
  const onPointerLeave = () => {
    pointer.current = null;
  };
  const onTap = (event: MouseEvent) => {
    const scene = world.current;
    if (!scene || (event.target as HTMLElement).closest("a, button")) return;
    const point = scene.toWorld(locate(event));
    if (stormAt(progress.current) > 0.5 && scene.storm.closeAt(point)) {
      setOpenTabs(scene.storm.open);
    } else if (progress.current > 0.93 && scene.addStar(locate(event))) {
      setOwnStars(scene.ownStars);
    }
  };

  const closeAllTabs = () => {
    world.current?.storm.closeAll();
    setOpenTabs(0);
  };
  const reopenTabs = () => {
    world.current?.storm.reopen();
    setOpenTabs(TAB_COUNT);
  };

  return {
    section, canvas, act, openTabs, ownStars, goTo, closeAllTabs, reopenTabs,
    pointerEvents: { onPointerMove, onPointerLeave, onPointerCancel: onPointerLeave, onClick: onTap },
  }; // prettier-ignore
};
