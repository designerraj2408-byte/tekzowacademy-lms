import type { LucideIcon } from "lucide-react";

export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
    </div>
  );
}

/**
 * Metric card. Pass `value={null}` when the metric isn't available yet so
 * the UI never shows invented numbers.
 */
export function StatCard({
  label,
  value,
  icon: Icon,
  note,
}: {
  label: string;
  value: string | number | null;
  icon: LucideIcon;
  note?: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className="grid size-9 place-items-center rounded-lg bg-accent text-brand-blue-deep">
          <Icon className="size-4.5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tabular-nums">
        {value ?? <span className="text-muted-foreground" aria-label="Not available yet">—</span>}
      </p>
      {note ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
    </div>
  );
}
