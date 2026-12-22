"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny shared store so the video player and the "Mark as complete" button
 * (separate components) see the same server-confirmed watch state.
 */
export type WatchSnapshot = {
  watchedSeconds: number;
  durationSeconds: number | null;
  maxPositionSeconds: number;
  canComplete: boolean;
};

const states = new Map<string, WatchSnapshot>();
const listeners = new Set<() => void>();

export function setWatchState(lessonId: string, next: WatchSnapshot) {
  states.set(lessonId, next);
  listeners.forEach((l) => l());
}

export function useWatchState(lessonId: string, initial: WatchSnapshot): WatchSnapshot {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => states.get(lessonId) ?? initial,
    () => initial,
  );
}

/** Whole-number percentage watched (0–100). */
export function watchedPercent(s: Pick<WatchSnapshot, "watchedSeconds" | "durationSeconds">): number {
  if (!s.durationSeconds) return 0;
  return Math.min(100, Math.floor((s.watchedSeconds / s.durationSeconds) * 100));
}
