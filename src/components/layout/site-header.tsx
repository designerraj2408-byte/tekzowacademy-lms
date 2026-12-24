import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { homePathForRoles } from "@/lib/permissions/roles";
import { cn } from "@/lib/utils";
import { BrandMark } from "./brand-mark";
import { CONTACT } from "@/features/marketing/site-content";
import { MobileSiteMenu } from "./mobile-site-menu";
import { SiteMegaNav } from "./site-mega-nav";
import { SiteSearch } from "./site-search";
import { getActiveCategories } from "@/features/courses/queries";
import { getSiteSettings } from "@/features/settings/queries";
import { BadgeCheck, LayoutDashboard, Mail, MapPin, Phone } from "lucide-react";
import { Facebook, Instagram, Linkedin, XLogo, Youtube } from "@/components/icons/social-icons";

function EnrollNow() {
  return (
    <Link href="/courses" className={cn(buttonVariants({ size: "lg" }), "hidden rounded-full sm:inline-flex")}>
      Enroll now
    </Link>
  );
}

function GuestActions() {
  return (
    <>
      <Link href="/login" className={cn(buttonVariants({ variant: "navy", size: "lg" }), "hidden rounded-full sm:inline-flex")}>
        Log in
      </Link>
      <EnrollNow />
    </>
  );
}

/** Streams in after the static shell: swaps guest buttons for "My dashboard". */
async function HeaderActions() {
  const user = await getCurrentUser();
  if (!user) return <GuestActions />;
  return (
    <>
      <Link href={homePathForRoles(user.roles) ?? "/dashboard"} className={cn(buttonVariants({ variant: "navy", size: "lg" }), "rounded-full max-sm:size-9 max-sm:px-0")} aria-label="My dashboard">
        <LayoutDashboard aria-hidden="true" />
        <span className="hidden sm:inline">My dashboard</span>
      </Link>
      <EnrollNow />
    </>
  );
}

async function NavWithCategories() {
  const cats = await getActiveCategories();
  const categories = cats.map((c) => ({ name: c.name, slug: c.slug }));
  return (
    <>
      <nav aria-label="Main" className="mx-auto hidden xl:block">
        <SiteMegaNav categories={categories} />
      </nav>
      <div className="flex items-center gap-1.5 max-xl:ml-auto sm:gap-2">
        <SiteSearch />
        <Suspense fallback={<GuestActions />}>
          <HeaderActions />
        </Suspense>
        <MobileSiteMenu categories={categories} />
      </div>
    </>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-white/90 backdrop-blur-md supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex h-[4.5rem] max-w-[90rem] items-center gap-3 px-4 sm:gap-6 sm:px-6 lg:px-8">
        <BrandMark className="shrink-0" />
        <Suspense fallback={<div className="ml-auto flex items-center gap-2"><GuestActions /></div>}>
          <NavWithCategories />
        </Suspense>
      </div>
    </header>
  );
}

const FOOTER_COLUMNS = [
  {
    title: "Learning",
    links: [
      { label: "All courses", href: "/courses" },
      { label: "Course categories", href: "/#categories" },
      { label: "Live classes", href: "/live-classes" },
      { label: "Learning paths", href: "/learning-paths" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Our instructors", href: "/instructors" },
      { label: "Career support", href: "/career-support" },
      { label: "Contact us", href: "/contact" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help centre", href: "/help" },
      { label: "FAQs", href: "/#faq" },
      { label: "Student support", href: "/student/support" },
      { label: "Verify certificate", href: "/verify" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms & conditions", href: "/terms" },
      { label: "Refund policy", href: "/refund-policy" },
    ],
  },
] as const;

const SOCIAL_ICONS = { facebook: Facebook, instagram: Instagram, linkedin: Linkedin, youtube: Youtube, x: XLogo } as const;

async function FooterSocial() {
  const { social } = await getSiteSettings();
  const entries = Object.entries(social) as [keyof typeof SOCIAL_ICONS, string][];
  if (entries.length === 0) return null;
  return (
    <ul className="mt-6 flex gap-2" aria-label="Social media">
      {entries.map(([k, href]) => {
        const Icon = SOCIAL_ICONS[k];
        return (
          <li key={k}>
            <a href={href} target="_blank" rel="noopener noreferrer" aria-label={k} className="grid size-9 place-items-center rounded-lg bg-white/[0.06] text-white/70 transition-colors hover:bg-brand-blue hover:text-white">
              <Icon className="size-4" aria-hidden="true" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative isolate overflow-hidden bg-brand-navy-deep text-white/70">
      <svg aria-hidden="true" className="absolute right-0 bottom-0 -z-10 h-40 w-[44rem] max-w-full" viewBox="0 0 700 160" preserveAspectRatio="none">
        <path d="M0 160 C 180 150 260 40 440 70 S 640 30 700 0 V160 Z" fill="#0a6cff" opacity="0.35" />
        <path d="M160 160 C 320 150 400 90 540 100 S 670 70 700 50 V160 Z" fill="#00a6ff" opacity="0.45" />
      </svg>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-14 pb-10 sm:px-6 sm:grid-cols-2 lg:grid-cols-[1.5fr_repeat(4,1fr)] lg:px-8">
        <div>
          <BrandMark inverted />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
            Industry-ready skills through expert-led courses, live classes and practical projects. Learn Skills. Build Your Future.
          </p>
          <ul className="mt-6 grid gap-2.5 text-sm">
            <li className="flex items-center gap-2.5">
              <Phone className="size-4 text-brand-cyan" aria-hidden="true" />
              <a href={CONTACT.phoneHref} className="hover:text-white">{CONTACT.phone}</a>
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
          <Suspense fallback={null}>
            <FooterSocial />
          </Suspense>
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
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-white/70 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>&copy; {"2026"} Tekzow Academy. All rights reserved. Learn Skills. Build Your Future.</p>
          <p className="flex items-center gap-1.5"><BadgeCheck className="size-3.5 text-brand-cyan" aria-hidden="true" /> ISO certified training provider</p>
        </div>
      </div>
    </footer>
  );
}
