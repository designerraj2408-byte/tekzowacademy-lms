import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { RANGE_LABEL, RANGES, type RangeKey } from "../params";

/** Previous/next pager for admin tables. `href(page)` builds each link. */
export function Pager({ page, pageCount, href }: { page: number; pageCount: number; href: (page: number) => string }) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">
        Page {page} of {pageCount}
      </span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} className={buttonVariants({ variant: "outline" })} rel="prev">
            <ChevronLeft aria-hidden="true" /> Previous
          </Link>
        ) : null}
        {page < pageCount ? (
          <Link href={href(page + 1)} className={buttonVariants({ variant: "outline" })} rel="next">
            Next <ChevronRight aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

export function TableWrap({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="surface overflow-x-auto [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-muted/50 [&_tbody_tr:last-child_td]:border-b-0">
      <table className="w-full min-w-[640px] text-left text-sm" aria-label={label}>
        {children}
      </table>
    </div>
  );
}

export const th = "border-b bg-muted/60 px-4 py-3 text-xs font-medium tracking-wide text-muted-foreground uppercase";
export const td = "border-b px-4 py-3.5 align-top";

export function Pill({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "success" | "warning" | "destructive" | "info" }) {
  const tones = {
    muted: "bg-muted text-muted-foreground",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    destructive: "bg-destructive/10 text-destructive",
    info: "bg-accent text-brand-blue-deep",
  } as const;
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", tones[tone])}>{children}</span>;
}

const control =
  "h-10 rounded-[10px] border border-input bg-card px-3 text-sm shadow-card outline-none transition-colors placeholder:text-muted-foreground hover:border-[#c9d3e1] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 aria-invalid:border-destructive";

/** Plain GET filter form; works without JavaScript. */
export function FilterForm({ children, action }: { children: React.ReactNode; action: string }) {
  return (
    <form action={action} method="get" role="search" className="surface mb-4 flex flex-wrap items-end gap-3 p-4">
      {children}
      <button type="submit" className={cn(buttonVariants({ variant: "default" }), "h-10")}>
        Apply
      </button>
      <Link href={action} className={cn(buttonVariants({ variant: "ghost" }), "h-10")}>
        Reset
      </Link>
    </form>
  );
}

export function FilterInput({ label, name, defaultValue, placeholder }: { label: string; name: string; defaultValue?: string; placeholder?: string }) {
  return (
    <label className="grid gap-1 text-xs font-medium text-muted-foreground">
      {label}
      <input type="search" name={name} defaultValue={defaultValue} placeholder={placeholder} maxLength={100} className={cn(control, "w-full text-foreground sm:w-64")} />
    </label>
  );
}

export function FilterSelect({
  label,
  name,
  defaultValue,
  options,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <label className="grid gap-1 text-xs font-medium text-muted-foreground">
      {label}
      <select name={name} defaultValue={defaultValue ?? ""} className={cn(control, "text-foreground")}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Date-range chips; 30 days is the default and has no query string. */
export function RangeNav({ range, base }: { range: RangeKey; base: string }) {
  return (
    <nav aria-label="Date range" className="mb-5 inline-flex max-w-full overflow-x-auto rounded-[10px] border bg-card p-0.5 shadow-card">
      {(Object.keys(RANGES) as RangeKey[]).map((r) => (
        <Link
          key={r}
          href={r === "30d" ? base : `${base}?range=${r}`}
          aria-current={range === r ? "page" : undefined}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
            range === r ? "bg-brand-navy text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {RANGE_LABEL[r]}
        </Link>
      ))}
    </nav>
  );
}
