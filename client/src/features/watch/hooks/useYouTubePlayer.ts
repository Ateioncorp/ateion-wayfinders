"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadYouTubeApi, STATE, type YTPlayer } from "./loadYouTubeApi";

export interface PlayerView {
  status: "idle" | "loading" | "ready" | "failed";
  playing: boolean;
  ended: boolean;
  time: number;
  duration: number;
  rate: number;
  muted: boolean;
  volume: number;
  error?: string;
}

const IDLE: PlayerView = {
  status: "idle",
  playing: false,
  ended: false,
  time: 0,
  duration: 0,
  rate: 1,
  muted: false,
  volume: 100,
};

/**
 * Drives YouTube's own embedded player through its public API, in privacy-enhanced mode. The
 * player and its branding stay visible; we only draw our own controls around it.
 */
export const useYouTubePlayer = (videoId: string) => {
  const mount = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const [view, setView] = useState<PlayerView>(IDLE);
  const patch = useCallback((change: Partial<PlayerView>) => {
    setView((current) => ({ ...current, ...change }));
  }, []);

  const start = useCallback(
    async (startAt = 0) => {
      if (player.current || !mount.current) return;
      patch({ status: "loading" });
      try {
        const YT = await loadYouTubeApi();
        if (!mount.current) return;
        const slot = document.createElement("div");
        mount.current.replaceChildren(slot);
        player.current = new YT.Player(slot, {
          host: "https://www.youtube-nocookie.com",
          videoId,
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            rel: 0,
            playsinline: 1,
            iv_load_policy: 3,
            start: Math.floor(startAt),
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              const instance = player.current;
              if (!instance) return;
              patch({ status: "ready", duration: instance.getDuration() });
              instance.playVideo();
            },
            onStateChange: ({ data }) => {
              const instance = player.current;
              patch({
                playing: data === STATE.playing || data === STATE.buffering,
                ended: data === STATE.ended,
                ...(instance && { duration: instance.getDuration() }),
              });
            },
            onError: () =>
              patch({
                status: "failed",
                error: "This video cannot be played here. You can still open it at the source.",
              }),
          },
        });
      } catch (error) {
        patch({
          status: "failed",
          error: error instanceof Error ? error.message : "The video player did not load",
        });
      }
    },
    [patch, videoId],
  );

  // Reads the playhead while playing. Pausing stops the timer.
  useEffect(() => {
    if (!view.playing) return;
    const timer = window.setInterval(() => {
      const instance = player.current;
      if (instance) patch({ time: instance.getCurrentTime(), duration: instance.getDuration() });
    }, 250);
    return () => window.clearInterval(timer);
  }, [view.playing, patch]);

  useEffect(
    () => () => {
      player.current?.destroy();
      player.current = null;
    },
    [],
  );

  const toggle = useCallback(() => {
    const instance = player.current;
    if (!instance) return;
    if (instance.getPlayerState() === STATE.playing) instance.pauseVideo();
    else instance.playVideo();
  }, []);

  const seek = useCallback(
    (seconds: number) => {
      const instance = player.current;
      if (!instance) return;
      const target = Math.min(Math.max(0, seconds), instance.getDuration() || seconds);
      instance.seekTo(target, true);
      patch({ time: target, ended: false });
    },
    [patch],
  );

  const skip = useCallback(
    (by: number) => {
      const instance = player.current;
      if (instance) seek(instance.getCurrentTime() + by);
    },
    [seek],
  );

  const setRate = useCallback(
    (rate: number) => {
      player.current?.setPlaybackRate(rate);
      patch({ rate });
    },
    [patch],
  );

  const setMuted = useCallback(
    (muted: boolean) => {
      if (muted) player.current?.mute();
      else player.current?.unMute();
      patch({ muted });
    },
    [patch],
  );

  const setVolume = useCallback(
    (volume: number) => {
      const instance = player.current;
      if (!instance) return;
      instance.setVolume(volume);
      if (volume > 0) instance.unMute();
      patch({ volume, muted: volume === 0 });
    },
    [patch],
  );

  return { mount, view, start, toggle, seek, skip, setRate, setMuted, setVolume };
};
