"use client";

import { useEffect, useRef, useState } from "react";

/* Minimal typings for the YouTube IFrame API. */
type YTPlayer = {
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  destroy(): void;
};
type YTNamespace = {
  Player: new (
    el: HTMLElement,
    opts: {
      host?: string;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayer;
  PlayerState: { PLAYING: number; PAUSED: number; ENDED: number };
};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;
function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT) resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      apiPromise = null;
      reject(new Error("Couldn't load the video player."));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

const REPORT_EVERY_MS = 5_000;
const SEEK_CHECK_MS = 1_000;
const SEEK_SLACK_S = 3;

/**
 * YouTube player (privacy-enhanced domain) that reports watch position.
 * Until the lesson is unlocked (90% watched) learners can rewind freely but
 * can't skip ahead past the furthest point they have watched; the server
 * independently refuses to credit skipped time.
 */
export function YouTubePlayer({
  videoId,
  title,
  startAt,
  maxAllowedStart,
  locked,
  onProgress,
}: {
  videoId: string;
  title: string;
  startAt: number;
  /** Furthest point already watched (from the server). */
  maxAllowedStart: number;
  /** When true, forward seeking past the watched point is blocked. */
  locked: boolean;
  onProgress: (positionSeconds: number, durationSeconds: number) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const onProgressRef = useRef(onProgress);
  const lockedRef = useRef(locked);
  const allowedRef = useRef(Math.max(maxAllowedStart, startAt));
  const [error, setError] = useState<string | null>(null);
  const [skipNotice, setSkipNotice] = useState(false);

  useEffect(() => {
    onProgressRef.current = onProgress;
    lockedRef.current = locked;
  }, [onProgress, locked]);

  useEffect(() => {
    let reportTimer: ReturnType<typeof setInterval> | null = null;
    let seekTimer: ReturnType<typeof setInterval> | null = null;
    let noticeTimer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const report = () => {
      const p = playerRef.current;
      if (!p) return;
      onProgressRef.current(Math.floor(p.getCurrentTime() || 0), Math.floor(p.getDuration() || 0));
    };

    // Runs every second: advance the allowed point while playing normally,
    // or jump back if the learner dragged past it.
    const guardSeek = () => {
      const p = playerRef.current;
      if (!p) return;
      const t = p.getCurrentTime() || 0;
      if (lockedRef.current && t > allowedRef.current + SEEK_SLACK_S) {
        p.seekTo(allowedRef.current, true);
        setSkipNotice(true);
        if (noticeTimer) clearTimeout(noticeTimer);
        noticeTimer = setTimeout(() => setSkipNotice(false), 3500);
        return;
      }
      allowedRef.current = Math.max(allowedRef.current, t);
    };

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !mountRef.current) return;
        const el = document.createElement("div");
        mountRef.current.replaceChildren(el);
        playerRef.current = new YT.Player(el, {
          host: "https://www.youtube-nocookie.com",
          videoId,
          playerVars: { rel: 0, modestbranding: 1, playsinline: 1, start: Math.max(0, Math.floor(startAt)) },
          events: {
            onReady: () => {
              seekTimer = setInterval(guardSeek, SEEK_CHECK_MS);
              report();
            },
            onStateChange: ({ data }) => {
              if (data === YT.PlayerState.PLAYING) {
                guardSeek();
                if (!reportTimer) reportTimer = setInterval(report, REPORT_EVERY_MS);
              } else {
                if (reportTimer) clearInterval(reportTimer);
                reportTimer = null;
                if (data === YT.PlayerState.PAUSED || data === YT.PlayerState.ENDED) report();
              }
            },
          },
        });
      })
      .catch((e: Error) => setError(e.message));

    return () => {
      cancelled = true;
      if (reportTimer) clearInterval(reportTimer);
      if (seekTimer) clearInterval(seekTimer);
      if (noticeTimer) clearTimeout(noticeTimer);
      try {
        report();
        playerRef.current?.destroy();
      } catch {
        /* player already gone */
      }
      playerRef.current = null;
    };
    // startAt only matters on first load of this video.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
      <div ref={mountRef} className="absolute inset-0 [&_iframe]:h-full [&_iframe]:w-full" aria-label={`Video: ${title}`} />
      {skipNotice ? (
        <div role="status" className="pointer-events-none absolute inset-x-0 top-3 mx-auto w-fit rounded-full bg-black/80 px-4 py-1.5 text-xs font-medium text-white">
          Skipping ahead unlocks after you&apos;ve watched 90% of the video.
        </div>
      ) : null}
      {error ? (
        <div role="alert" className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white">
          {error} Check your connection and reload the page.
        </div>
      ) : null}
    </div>
  );
}
