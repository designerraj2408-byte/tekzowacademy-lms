/** Learning activity helpers (pure, unit-tested). Days are IST calendar days. */

const DAY = 86_400_000;
export const istDay = (d: Date | number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);

/** Consecutive active days ending today (or yesterday, so a streak survives until the day ends). */
export function learningStreak(activeDays: Iterable<string>, now: number): { current: number; best: number } {
  const set = new Set(activeDays);
  let current = 0;
  let cursor = now;
  if (!set.has(istDay(cursor))) cursor -= DAY;
  while (set.has(istDay(cursor))) {
    current++;
    cursor -= DAY;
  }
  const sorted = [...set].sort();
  let best = 0, run = 0, prev: number | null = null;
  for (const k of sorted) {
    const t = Date.parse(`${k}T00:00:00Z`);
    run = prev !== null && t - prev === DAY ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return { current, best: Math.max(best, current) };
}

/** Minutes of video credited per day over the last `days` days, oldest first. */
export function minutesPerDay(rows: { updated_at: string; watched_seconds: number }[], now: number, days = 7) {
  const totals = new Map<string, number>();
  for (const r of rows) totals.set(istDay(new Date(r.updated_at)), (totals.get(istDay(new Date(r.updated_at))) ?? 0) + r.watched_seconds);
  return Array.from({ length: days }, (_, i) => {
    const d = now - (days - 1 - i) * DAY;
    return { key: istDay(d), label: new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }).format(d), minutes: Math.round((totals.get(istDay(d)) ?? 0) / 60) };
  });
}
