"use client";

import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { cn } from "@/lib/utils";
import { useYouTubePlayer } from "../hooks/useYouTubePlayer";
import { clock } from "../youtube";

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const SKIP = 10;
const NEAR_END = 0.92;
/** Stopping sooner than this is not worth resuming. */
const RESUME_FROM = 5;
const resumeKey = (videoId: string) => `wf-resume-${videoId}`;

const noSubscription = () => () => {};
/** Where this person stopped last time. It stays in this browser and is never sent anywhere. */
const readResumePoint = (videoId: string) => {
  try {
    const saved = Number(window.localStorage.getItem(resumeKey(videoId)));
    return Number.isFinite(saved) && saved > RESUME_FROM ? saved : 0;
  } catch {
    return 0; // private mode: no resume point
  }
};

interface WatchPlayerProps {
  videoId: string;
  title: string;
  /** Called once each time a play-through gets to its last stretch, and once when it ends. */
  onMilestone?: (milestone: "nearEnd" | "ended") => void;
}

const iconButton =
  "grid size-9 shrink-0 sm:size-10 cursor-pointer place-items-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-premium disabled:cursor-default disabled:opacity-40";
const fill = (percent: number) => ({ "--fill": `${percent}%` }) as CSSProperties;

/** YouTube's large picture. Older videos have none and answer with a tiny grey one instead. */
function Poster({ videoId }: { videoId: string }) {
  const [size, setSize] = useState("maxresdefault");
  const fallBack = () => setSize("hqdefault");
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://i.ytimg.com/vi/${videoId}/${size}.jpg`}
      alt=""
      referrerPolicy="no-referrer"
      onError={fallBack}
      onLoad={(event) => {
        if (event.currentTarget.naturalWidth <= 120 && size !== "hqdefault") fallBack();
      }}
      className="absolute inset-0 size-full object-cover"
    />
  );
}

/**
 * The player. YouTube's embedded player sits in the frame with its own branding untouched; the
 * controls under it are ours and talk to it through YouTube's public API. Nothing is requested
 * from YouTube but the poster until the visitor presses play.
 */
export function WatchPlayer({ videoId, title, onMilestone }: WatchPlayerProps) {
  const stage = useRef<HTMLDivElement>(null);
  const { mount, view, start, toggle, seek, skip, setRate, setMuted, setVolume } =
    useYouTubePlayer(videoId);
  // 0 while the page is being built on the server, so both sides agree at first.
  const resumeAt = useSyncExternalStore(
    noSubscription,
    () => readResumePoint(videoId),
    () => 0,
  );
  const [fullscreen, setFullscreen] = useState(false);
  const fired = useRef({ nearEnd: false, ended: false });
  const started = view.status !== "idle";
  const live = view.status === "ready";

  useEffect(() => {
    if (!live || view.duration <= 0) return;
    try {
      if (view.ended || view.time >= view.duration - 5) {
        window.localStorage.removeItem(resumeKey(videoId));
      } else if (view.time > RESUME_FROM) {
        window.localStorage.setItem(resumeKey(videoId), String(Math.floor(view.time)));
      }
    } catch {
      /* private mode */
    }
  }, [live, view.time, view.duration, view.ended, videoId]);

  useEffect(() => {
    if (view.ended && !fired.current.ended) {
      fired.current.ended = true;
      onMilestone?.("ended");
    }
    if (view.duration > 0 && view.time / view.duration >= NEAR_END && !fired.current.nearEnd) {
      fired.current.nearEnd = true;
      onMilestone?.("nearEnd");
    }
    // Seeking back to the start begins a new play-through.
    if (view.duration > 0 && view.time / view.duration < 0.5 && !view.ended) {
      fired.current = { nearEnd: false, ended: false };
    }
  }, [view.ended, view.time, view.duration, onMilestone]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stage.current?.requestFullscreen?.();
  }, []);

  // Keyboard shortcuts, as on other video sites. They never act while someone is typing.
  useEffect(() => {
    if (!live) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const typing = target?.closest(
        "input:not([type=range]), textarea, select, [contenteditable]",
      );
      const onButton = target?.closest("button, a");
      if (typing) return;
      const key = event.key.toLowerCase();
      const act = (run: () => void) => {
        event.preventDefault();
        run();
      };
      if (key === "k" || (key === " " && !onButton)) act(toggle);
      else if (key === "j") act(() => skip(-SKIP));
      else if (key === "l") act(() => skip(SKIP));
      else if (key === "m") act(() => setMuted(!view.muted));
      else if (key === "f") act(toggleFullscreen);
      else if (key === "<" || key === ",") {
        act(() => setRate(RATES[Math.max(0, RATES.indexOf(view.rate) - 1)] ?? 1));
      } else if (key === ">" || key === ".") {
        act(() => setRate(RATES[Math.min(RATES.length - 1, RATES.indexOf(view.rate) + 1)] ?? 1));
      }
    };
    // Clicking the video moves focus into YouTube's frame, where our keys cannot be heard.
    const reclaim = () =>
      window.setTimeout(() => {
        if (document.activeElement?.tagName === "IFRAME") stage.current?.focus();
      }, 0);
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", reclaim);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", reclaim);
    };
  }, [live, toggle, skip, setMuted, setRate, toggleFullscreen, view.muted, view.rate]);

  const progress = view.duration > 0 ? Math.min(100, (view.time / view.duration) * 100) : 0;

  const volume = view.muted ? 0 : view.volume;

  return (
    <div
      ref={stage}
      tabIndex={-1}
      className={cn(
        "flex flex-col overflow-hidden rounded-xl bg-stage text-white outline-none",
        fullscreen && "h-full rounded-none",
      )}
    >
      <div className={cn("relative", fullscreen ? "min-h-0 flex-1" : "aspect-video")}>
        {/* YouTube's player goes here. Nothing covers it once it has loaded. */}
        <div ref={mount} className="absolute inset-0 [&_iframe]:size-full" />

        {!live && (
          <div className="absolute inset-0 grid place-items-center bg-stage">
            <Poster videoId={videoId} />
            {view.status === "failed" ? (
              <p role="alert" className="relative max-w-sm rounded-lg bg-stage p-4 text-center">
                {view.error}
              </p>
            ) : (
              <div className="relative flex flex-col items-center gap-3">
                <button
                  type="button"
                  disabled={started}
                  onClick={() => void start(resumeAt)}
                  aria-label={
                    resumeAt > 0 ? `Resume ${title} at ${clock(resumeAt)}` : `Play ${title}`
                  }
                  className="grid size-18 cursor-pointer place-items-center rounded-full bg-premium text-premium-foreground shadow-lg transition-transform hover:scale-105 focus-visible:outline-white disabled:animate-pulse sm:size-20"
                >
                  <Play aria-hidden className="ml-1 size-8 fill-current" />
                </button>
                {started ? (
                  <p role="status" className="rounded-md bg-stage/85 px-3 py-1 text-sm">
                    Getting the player ready
                  </p>
                ) : (
                  resumeAt > 0 && (
                    <p className="flex items-center gap-3 rounded-md bg-stage/85 px-4 py-2 text-sm">
                      Resume at {clock(resumeAt)}
                      <button
                        type="button"
                        onClick={() => void start(0)}
                        className="cursor-pointer font-semibold underline underline-offset-4 focus-visible:outline-white"
                      >
                        Start over
                      </button>
                    </p>
                  )
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div role="group" aria-label="Video controls" className="px-3 pb-1.5">
        <input
          type="range"
          min={0}
          max={Math.max(1, Math.floor(view.duration))}
          step={1}
          value={Math.floor(view.time)}
          disabled={!live}
          aria-label="Position in the video"
          aria-valuetext={`${clock(view.time)} of ${clock(view.duration)}`}
          onChange={(event) => seek(Number(event.target.value))}
          style={fill(progress)}
          className="player-range block"
        />
        <div className="flex items-center gap-0.5">
          <button type="button" disabled={!live} onClick={toggle} className={iconButton}>
            {view.playing ? (
              <Pause aria-hidden className="size-6 fill-current" />
            ) : (
              <Play aria-hidden className="size-6 fill-current" />
            )}
            <span className="sr-only">{view.playing ? "Pause" : "Play"}</span>
          </button>
          <button
            type="button"
            title="Back 10 seconds (J)"
            disabled={!live}
            onClick={() => skip(-SKIP)}
            className={iconButton}
          >
            <RotateCcw aria-hidden className="size-5" />
            <span className="sr-only">Back 10 seconds</span>
          </button>
          <button
            type="button"
            title="Forward 10 seconds (L)"
            disabled={!live}
            onClick={() => skip(SKIP)}
            className={iconButton}
          >
            <RotateCw aria-hidden className="size-5" />
            <span className="sr-only">Forward 10 seconds</span>
          </button>
          <button
            type="button"
            title="Sound (M)"
            disabled={!live}
            onClick={() => setMuted(!view.muted)}
            className={iconButton}
          >
            {view.muted ? (
              <VolumeX aria-hidden className="size-5" />
            ) : (
              <Volume2 aria-hidden className="size-5" />
            )}
            <span className="sr-only">{view.muted ? "Turn sound on" : "Mute"}</span>
          </button>
          <div className="hidden w-20 sm:block">
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              disabled={!live}
              aria-label="Volume"
              onChange={(event) => setVolume(Number(event.target.value))}
              style={fill(volume)}
              className="player-range block"
            />
          </div>
          <span
            aria-hidden
            className="px-1 text-xs whitespace-nowrap sm:px-2 sm:text-sm tabular-nums"
          >
            {clock(view.time)} / {clock(view.duration)}
          </span>
          <select
            aria-label="Speed"
            title="Speed (comma and full stop)"
            value={view.rate}
            disabled={!live}
            onChange={(event) => setRate(Number(event.target.value))}
            className="ml-auto h-9 w-12 cursor-pointer appearance-none rounded-md bg-transparent text-center text-sm font-semibold hover:bg-white/15 focus-visible:outline-premium disabled:opacity-40 [&>option]:text-foreground"
          >
            {RATES.map((rate) => (
              <option key={rate} value={rate}>
                {rate}x
              </option>
            ))}
          </select>
          <button
            type="button"
            title="Full screen (F)"
            disabled={!live}
            onClick={toggleFullscreen}
            className={iconButton}
          >
            {fullscreen ? (
              <Minimize2 aria-hidden className="size-5" />
            ) : (
              <Maximize2 aria-hidden className="size-5" />
            )}
            <span className="sr-only">{fullscreen ? "Leave full screen" : "Full screen"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
