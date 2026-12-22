/**
 * Small server-rendered bar chart (no client JS). One series, daily bars,
 * with an accessible table fallback for screen readers.
 */
export function BarChart({
  title,
  data,
  format = (v) => String(v),
  color = "var(--color-brand-blue-deep, #4176BA)",
}: {
  title: string;
  data: { label: string; value: number }[];
  format?: (v: number) => string;
  color?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);
  const w = 600;
  const h = 140;
  const gap = 2;
  const bw = Math.max(1, w / data.length - gap);
  return (
    <figure className="grid gap-2 rounded-xl border bg-card p-5">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-muted-foreground">Total {format(total)}</span>
      </figcaption>
      <svg viewBox={`0 0 ${w} ${h + 18}`} className="h-auto w-full" role="img" aria-label={`${title}: total ${format(total)}`}>
        <line x1="0" y1={h} x2={w} y2={h} stroke="currentColor" strokeOpacity="0.15" />
        {data.map((d, i) => {
          const bh = d.value === 0 ? 0 : Math.max(2, (d.value / max) * (h - 8));
          return (
            <rect key={d.label} x={i * (bw + gap)} y={h - bh} width={bw} height={bh} rx="2" fill={color}>
              <title>{`${d.label}: ${format(d.value)}`}</title>
            </rect>
          );
        })}
        <text x="0" y={h + 14} fontSize="11" fill="currentColor" fillOpacity="0.6">{data[0]?.label}</text>
        <text x={w} y={h + 14} fontSize="11" fill="currentColor" fillOpacity="0.6" textAnchor="end">{data.at(-1)?.label}</text>
      </svg>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}><th scope="row">{d.label}</th><td>{format(d.value)}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
