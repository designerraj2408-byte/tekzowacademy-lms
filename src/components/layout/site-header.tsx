import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BrandMark } from "./brand-mark";

/** Public header. Catalogue/Programs/Pricing links are added in Phase 2. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <BrandMark />
        <nav aria-label="Account" className="ml-auto flex items-center gap-2">
          <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }), "h-9 px-3")}>
            Log in
          </Link>
          <Link href="/register" className={cn(buttonVariants(), "h-9 px-4")}>
            Get started
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>&copy; {"2026"} Tekzow Academy</p>
        <p>Privacy, terms and refund policies will be published before launch.</p>
      </div>
    </footer>
  );
}
