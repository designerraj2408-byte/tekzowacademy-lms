"use client";

import Link from "next/link";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { History, X } from "lucide-react";

const KEY = "tekzow:recently-viewed";
type Item = { slug: string; title: string };

function parse(raw: string): Item[] {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.filter((x) => x && typeof x.slug === "string" && typeof x.title === "string").slice(0, 8) : [];
  } catch {
    return [];
  }
}

/** Remembers a course visit on this device only (no server storage). */
const read = () => parse(typeof localStorage === "undefined" ? "[]" : (localStorage.getItem(KEY) ?? "[]"));

const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
const snapshot = () => localStorage.getItem(KEY) ?? "[]";

export function TrackRecentlyViewed({ slug, title }: Item) {
  useEffect(() => {
    const next = [{ slug, title }, ...read().filter((i) => i.slug !== slug)].slice(0, 8);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  }, [slug, title]);
  return null;
}

export function RecentlyViewed() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  const items = useMemo(() => parse(raw), [raw]);
  if (!items.length) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><History className="size-3.5" aria-hidden="true" />Recently viewed:</span>
      {items.slice(0, 5).map((i) => (
        <Link key={i.slug} href={`/courses/${i.slug}`} className="max-w-56 truncate rounded-full border bg-white px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-brand-blue hover:text-brand-blue">
          {i.title}
        </Link>
      ))}
      <button
        type="button"
        onClick={() => {
          localStorage.removeItem(KEY);
          listeners.forEach((l) => l());
        }}
        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
      >
        <X className="size-3" aria-hidden="true" /> Clear
      </button>
    </div>
  );
}
