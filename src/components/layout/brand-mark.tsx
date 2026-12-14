import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Text wordmark placeholder until the official Tekzow Academy logo files
 * are supplied. Swap the inner markup for an <Image> once assets arrive.
 */
export function BrandMark({
  href = "/",
  inverted = false,
  className,
}: {
  href?: string;
  inverted?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-md font-semibold tracking-tight focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        inverted ? "text-white" : "text-brand-navy",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-8 place-items-center rounded-lg bg-brand-cyan text-sm font-bold text-brand-navy"
      >
        T
      </span>
      <span>
        Tekzow <span className={inverted ? "text-brand-cyan" : "text-brand-blue-deep"}>Academy</span>
      </span>
    </Link>
  );
}
