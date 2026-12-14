"use client";

/** Renders a timestamp in the viewer's own timezone. */
export function LocalTime({ iso, dateOnly = false }: { iso: string; dateOnly?: boolean }) {
  const d = new Date(iso);
  const text = dateOnly
    ? d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
    : d.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {text}
    </time>
  );
}
