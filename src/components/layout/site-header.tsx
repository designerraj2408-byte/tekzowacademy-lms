import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { homePathForRoles } from "@/lib/permissions/roles";
import { cn } from "@/lib/utils";
import { BrandMark } from "./brand-mark";
import { MobileSiteMenu } from "./mobile-site-menu";

export const SITE_NAV = [
  { label: "Courses", href: "/courses" },
  { label: "Categories", href: "/#categories" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Pricing", href: "/pricing" },
] as const;

function GuestActions() {
  return (
    <>
      <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }), "hidden h-9 px-3 sm:inline-flex")}>
        Log in
      </Link>
      <Link href="/register" className={cn(buttonVariants(), "h-9 px-4")}>
        Get started
      </Link>
    </>
  );
}

/** Streams in after the static shell: swaps guest buttons for "My dashboard". */
async function HeaderActions() {
  const user = await getCurrentUser();
  if (!user) return <GuestActions />;
  return (
    <Link href={homePathForRoles(user.roles) ?? "/dashboard"} className={cn(buttonVariants(), "h-9 px-4")}>
      My dashboard
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <BrandMark />
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {SITE_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Suspense fallback={<GuestActions />}>
            <HeaderActions />
          </Suspense>
          <MobileSiteMenu items={SITE_NAV.map((i) => ({ label: i.label, href: i.href }))} />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t bg-brand-navy text-white/80">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <BrandMark inverted />
          <p className="mt-3 max-w-sm text-sm text-white/60">
            Career-focused courses with projects, assessments and mentor support.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Learn</p>
          <ul className="mt-3 grid gap-2 text-sm">
            <li><Link href="/courses" className="hover:text-white">All courses</Link></li>
            <li><Link href="/pricing" className="hover:text-white">Pricing</Link></li>
            <li><Link href="/register" className="hover:text-white">Create account</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Account</p>
          <ul className="mt-3 grid gap-2 text-sm">
            <li><Link href="/login" className="hover:text-white">Log in</Link></li>
            <li><Link href="/forgot-password" className="hover:text-white">Reset password</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-white/50 sm:flex-row sm:justify-between sm:px-6">
          <p>&copy; {"2026"} Tekzow Academy</p>
          <p>Privacy, terms and refund policies will be published before launch.</p>
        </div>
      </div>
    </footer>
  );
}
