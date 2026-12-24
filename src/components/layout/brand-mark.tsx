import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** Official Tekzow Academy logo (from tekzowacademy.com). */
export function BrandMark({
  href = "/",
  inverted = false,
  compact = false,
  className,
}: {
  href?: string;
  /** White-text version for dark backgrounds. */
  inverted?: boolean;
  /** Icon only (tight spaces such as a collapsed sidebar). */
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="Tekzow Academy home"
      className={cn(
        "inline-flex shrink-0 items-center rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        className,
      )}
    >
      {compact ? (
        <Image src="/brand/logo-mark.png" alt="Tekzow Academy" width={32} height={32} className="size-8" priority />
      ) : (
        <Image
          src={inverted ? "/brand/logo-stacked-white.png" : "/brand/logo-stacked.png"}
          alt="Tekzow Academy"
          width={400}
          height={105}
          className="h-9 w-auto sm:h-10"
          priority
        />
      )}
    </Link>
  );
}
