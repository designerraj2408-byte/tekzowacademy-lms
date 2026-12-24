/** Month helpers on plain dates (no time zones involved). */

export type CalendarDay = { date: string; day: number; inMonth: boolean };

/** Monday-first weeks covering `month` ("YYYY-MM"). */
export function monthGrid(month: string): CalendarDay[] {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = Math.ceil((lead + length) / 7) * 7;
  return Array.from({ length: cells }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1, 1 - lead + i));
    return { date: d.toISOString().slice(0, 10), day: d.getUTCDate(), inMonth: d.getUTCMonth() === m - 1 };
  });
}

export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}

/** "Add to calendar" link for a class. Never includes the meeting link. */
export function googleCalendarUrl(c: { title: string; course: string; startsAt: string; endsAt: string }): string {
  const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: c.title,
    dates: `${stamp(c.startsAt)}/${stamp(c.endsAt)}`,
    details: `${c.course} live class. Join from your Tekzow Academy dashboard.`,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
