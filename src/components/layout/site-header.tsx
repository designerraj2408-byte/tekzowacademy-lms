import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { homePathForRoles } from "@/lib/permissions/roles";
import { cn } from "@/lib/utils";
import { BrandMark } from "./brand-mark";
import { CONTACT } from "@/features/marketing/site-content";
import { MobileSiteMenu } from "./mobile-site-menu";
import { SiteNavLinks } from "./site-nav-links";
import { BadgeCheck, LayoutDashboard, Mail, MapPin, Phone } from "lucide-react";

export const SITE_NAV = [
  { label: "Courses", href: "/courses" },
  { label: "Categories", href: "/#categories" },
  { label: "About", href: "/about" },
  { label: "Pricing", href: "/pricing" },
  { label: "Contact", href: "/contact" },
] as const;

function GuestActions() {
  return (
    <>
      <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }), "hidden sm:inline-flex")}>
        Log in
      </Link>
      <Link href="/register" className={buttonVariants()}>
        <span className="sm:hidden">Join</span>
        <span className="hidden sm:inline">Get started</span>
      </Link>
    </>
  );
}

/** Streams in after the static shell: swaps guest buttons for "My dashboard". */
async function HeaderActions() {
  const user = await getCurrentUser();
  if (!user) return <GuestActions />;
  return (
    <Link href={homePathForRoles(user.roles) ?? "/dashboard"} className={buttonVariants()}>
      <LayoutDashboard aria-hidden="true" />
      <span className="hidden sm:inline">My dashboard</span>
      <span className="sm:hidden">Dashboard</span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-white/85 backdrop-blur-md supports-[backdrop-filter]:bg-white/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-8 sm:px-6 lg:px-8">
        <BrandMark className="min-w-0 [&_img]:h-5 sm:[&_img]:h-[26px]" />
        <nav aria-label="Main" className="hidden md:block">
          <Suspense fallback={<SiteNavLinksStatic />}>
            <SiteNavLinks items={SITE_NAV} />
          </Suspense>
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

function SiteNavLinksStatic() {
  return (
    <ul className="flex items-center gap-0.5">
      {SITE_NAV.map((i) => (
        <li key={i.href}>
          <Link href={i.href} className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground">{i.label}</Link>
        </li>
      ))}
    </ul>
  );
}

const FOOTER_COLUMNS = [
  {
    title: "Learn",
    links: [
      { label: "All courses", href: "/courses" },
      { label: "Categories", href: "/#categories" },
      { label: "Pricing", href: "/pricing" },
      { label: "Verify a certificate", href: "/verify" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Create account", href: "/register" },
      { label: "Log in", href: "/login" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms of use", href: "/terms" },
      { label: "Refund policy", href: "/refund-policy" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="bg-brand-navy text-white/70">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-14 pb-10 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)] lg:px-8">
        <div>
          <BrandMark inverted />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
            Learn from industry experts and gain real-world skills. Tekzow Academy — where careers take flight.
          </p>
          <ul className="mt-6 grid gap-2.5 text-sm">
            <li className="flex items-center gap-2.5">
              <Phone className="size-4 text-brand-cyan" aria-hidden="true" />
              <a href={CONTACT.phoneHref} className="hover:text-white">{CONTACT.phone}</a>
              <span className="text-white/40">24/7</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="size-4 text-brand-cyan" aria-hidden="true" />
              <a href={`mailto:${CONTACT.email}`} className="hover:text-white">{CONTACT.email}</a>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-brand-cyan" aria-hidden="true" />
              <span className="text-white/60">{CONTACT.address}</span>
            </li>
          </ul>
        </div>
        {FOOTER_COLUMNS.map((col) => (
          <div key={col.title}>
            <p className="text-sm font-semibold text-white">{col.title}</p>
            <ul className="mt-4 grid gap-2.5 text-sm">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="transition-colors hover:text-white">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>&copy; {"2026"} Tekzow Academy. All rights reserved.</p>
          <p className="flex items-center gap-1.5"><BadgeCheck className="size-3.5 text-brand-cyan" aria-hidden="true" /> ISO certified training provider</p>
        </div>
      </div>
    </footer>
  );
}
