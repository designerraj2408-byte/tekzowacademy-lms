import { cn } from "@/lib/utils";

const STYLES = {
  todo: "bg-muted text-muted-foreground",
  submitted: "bg-accent text-brand-navy",
  graded: "bg-success/10 text-success",
  late: "bg-warning/10 text-warning",
  overdue: "bg-destructive/10 text-destructive",
  passed: "bg-success/10 text-success",
  failed: "bg-destructive/10 text-destructive",
} as const;

export function StatusBadge({ tone, children }: { tone: keyof typeof STYLES; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", STYLES[tone])}>{children}</span>
  );
}
