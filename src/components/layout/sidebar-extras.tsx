import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BarChart3, GraduationCap, SquarePlus } from "lucide-react";
import type { Portal } from "@/lib/permissions/roles";

const PROMO: Record<Portal, { title: string; text: string; cta: string; href: string; icon: typeof GraduationCap }> = {
  student: { title: "Unlock more courses", text: "Get access to more programmes and learn faster.", cta: "Explore courses", href: "/courses", icon: GraduationCap },
  teacher: { title: "Share what you know", text: "Build your next course.", cta: "Create course", href: "/teacher/courses/new", icon: SquarePlus },
  admin: { title: "See how it's going", text: "Courses, teachers and revenue.", cta: "Open reports", href: "/admin/reports", icon: BarChart3 },
};

/** Promo card shown at the bottom of the expanded navy sidebar. */
export function SidebarPromo({ portal, onNavigate }: { portal: Portal; onNavigate?: () => void }) {
  const p = PROMO[portal];
  const Icon = p.icon;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#0a5cf5] to-[#0090ff] p-4 text-center">
      <div className="pointer-events-none absolute -top-10 -right-10 size-28 rounded-full bg-brand-cyan/20 blur-2xl" aria-hidden="true" />
      {portal === "student" ? (
        <Image src="/brand/art/cap-books.webp" alt="" width={180} height={120} className="animate-float mx-auto h-24 w-auto object-contain drop-shadow-[0_10px_20px_rgba(0,140,255,0.35)]" />
      ) : (
        <span className="animate-float mx-auto grid size-11 place-items-center rounded-xl bg-white/20 text-white">
          <Icon className="size-6" aria-hidden="true" />
        </span>
      )}
      <p className="mt-3 text-sm font-semibold text-white">{p.title}</p>
      <p className="mt-0.5 text-xs text-white/85">{p.text}</p>
      <Link
        href={p.href as never}
        onClick={onNavigate}
        className="shine mt-3 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-white text-xs font-semibold text-brand-blue-deep transition-colors hover:bg-white/90 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
      >
        {p.cta} <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

/** Soft wave decoration at the very bottom of the sidebar. */
export function SidebarWave() {
  return (
    <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full" viewBox="0 0 256 96" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 52 C 60 20, 120 80, 256 40 L256 96 L0 96 Z" fill="#0A6CFF" opacity="0.18" />
      <path d="M0 70 C 80 44, 150 96, 256 62 L256 96 L0 96 Z" fill="#00A6FF" opacity="0.14" />
    </svg>
  );
}
