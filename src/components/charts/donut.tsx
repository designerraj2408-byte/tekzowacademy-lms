/** Server-rendered donut with an animated draw-in. Segments are percentages that sum to ≤ 100. */
export function Donut({
  segments,
  centerValue,
  centerLabel,
  size = 148,
  label,
}: {
  segments: { value: number; color: string }[];
  centerValue: string;
  centerLabel: string;
  size?: number;
  label: string;
}) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const lens = segments.map((s) => (Math.max(0, s.value) / 100) * c);
  const offsets = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <figure className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 128 128" className="size-full -rotate-90" role="img" aria-label={label}>
        <circle cx="64" cy="64" r={r} fill="none" stroke="#EEF2F8" strokeWidth="12" />
        {segments.map((s, i) => {
          const len = lens[i];
          return len > 0 ? (
            <circle
              key={i}
              cx="64"
              cy="64"
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth="12"
              strokeLinecap={len > 6 ? "round" : "butt"}
              strokeDasharray={`${Math.max(0, len - (segments.length > 1 ? 2 : 0))} ${c}`}
              strokeDashoffset={-offsets[i]}
              className="animate-ring"
              style={{ ["--ring-len" as string]: `${c}`, animationDelay: `${0.15 + i * 0.15}s` }}
            />
          ) : null;
        })}
      </svg>
      <figcaption className="absolute inset-0 grid place-content-center text-center">
        <span className="text-2xl leading-none font-bold text-brand-navy tabular-nums">{centerValue}</span>
        <span className="mt-1 text-[11px] leading-tight text-muted-foreground">{centerLabel}</span>
      </figcaption>
    </figure>
  );
}
