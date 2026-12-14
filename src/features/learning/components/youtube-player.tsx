"use client";

import { useEffect, useRef, useState } from "react";

/* Minimal typings for the YouTube IFrame API. */
type YTPlayer = {
  getCurrentTime(): number;
  getDuration(): number;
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

const REPORT_EVERY_MS = 15_000;
const COMPLETE_AT = 0.9; // fraction watched that counts as complete

/**
 * YouTube player (privacy-enhanced domain) that reports watch position.
 * Captions and playback speed are available in YouTube's own controls.
 */
export function YouTubePlayer({
  videoId,
  title,
  startAt,
  onProgress,
}: {
  videoId: string;
  title: string;
  startAt: number;
  onProgress: (positionSeconds: number, completed: boolean) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const reportedComplete = useRef(false);
  const onProgressRef = useRef(onProgress);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    let cancelled = false;
    reportedComplete.current = false;

    const report = (forceComplete = false) => {
      const p = playerRef.current;
      if (!p) return;
      const pos = Math.floor(p.getCurrentTime() || 0);
      const dur = p.getDuration() || 0;
      const complete = forceComplete || (dur > 0 && pos / dur >= COMPLETE_AT);
      if (complete && reportedComplete.current) {
        onProgressRef.current(pos, false);
        return;
      }
      if (complete) reportedComplete.current = true;
      onProgressRef.current(pos, complete);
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
            onStateChange: ({ data }) => {
              if (data === YT.PlayerState.PLAYING) {
                if (!interval) interval = setInterval(() => report(), REPORT_EVERY_MS);
              } else {
                if (interval) clearInterval(interval);
                interval = null;
                if (data === YT.PlayerState.PAUSED) report();
                if (data === YT.PlayerState.ENDED) report(true);
              }
            },
          },
        });
      })
      .catch((e: Error) => setError(e.message));

    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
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
      {error ? (
        <div role="alert" className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white">
          {error} Check your connection and reload the page.
        </div>
      ) : null}
    </div>
  );
}
