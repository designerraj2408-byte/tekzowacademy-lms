import { priceDisplay } from "@/lib/money";
import { cn } from "@/lib/utils";

export function PriceTag({
  priceMinor,
  saleMinor,
  currency,
  size = "md",
  className,
}: {
  priceMinor: number | null | undefined;
  saleMinor: number | null | undefined;
  currency: string | null | undefined;
  size?: "md" | "lg";
  className?: string;
}) {
  const p = priceDisplay(priceMinor, saleMinor, currency);
  const big = size === "lg";

  if (p.kind === "unset") {
    return <span className={cn("text-sm text-muted-foreground", className)}>Price coming soon</span>;
  }
  if (p.kind === "free") {
    return <span className={cn("font-semibold text-success", big ? "text-2xl" : "text-base", className)}>Free</span>;
  }
  return (
    <span className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className={cn("font-semibold tabular-nums", big ? "text-2xl" : "text-base")}>{p.current}</span>
      {p.original ? (
        <>
          <span className="text-sm text-muted-foreground tabular-nums line-through">
            <span className="sr-only">Original price </span>
            {p.original}
          </span>
          {p.discountPercent ? (
            <span className="text-xs font-semibold text-success">{p.discountPercent}% off</span>
          ) : null}
        </>
      ) : null}
    </span>
  );
}
