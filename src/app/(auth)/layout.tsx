import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Award, BadgeCheck, PlayCircle } from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { STATS } from "@/features/marketing/site-content";

const POINTS = [
  { icon: PlayCircle, text: "Video lessons, notes and resources you can resume anywhere" },
  { icon: BadgeCheck, text: "Assignments and quizzes reviewed by industry mentors" },
  { icon: Award, text: "Certificates that employers can verify online" },
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main id="main" className="flex flex-col px-4 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <BrandMark className="[&_img]:h-6" />
          <Link href="/" className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden="true" /> <span className="sr-only sm:not-sr-only">Back to site</span>
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">{children}</div>
        </div>
        <p className="text-center text-xs text-muted-foreground">
          By continuing you agree to our <Link href="/terms" className="underline-offset-2 hover:underline">Terms</Link> and{" "}
          <Link href="/privacy" className="underline-offset-2 hover:underline">Privacy policy</Link>.
        </p>
      </main>
      <aside aria-hidden="true" className="relative hidden overflow-hidden bg-brand-navy p-12 text-white lg:flex lg:flex-col">
        <Image src="/brand/auth-panel.webp" alt="" fill sizes="50vw" className="animate-in-fade object-cover object-bottom" priority />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-navy from-15% via-brand-navy/10 via-50% to-brand-navy/80" />
        <div className="relative max-w-lg">
          <p className="text-xs font-semibold tracking-[0.08em] text-brand-cyan uppercase">Tekzow Academy</p>
          <p className="mt-4 text-[2rem] leading-tight font-semibold">Learn. Build. Get hired.</p>
          <ul className="mt-8 grid gap-4">
            {POINTS.map((p) => (
              <li key={p.text} className="flex items-start gap-3 text-[0.9375rem] text-white/80">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/10 text-brand-cyan"><p.icon className="size-4" /></span>
                <span className="pt-1">{p.text}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mt-auto grid gap-6">
          <div className="flex items-end justify-between gap-6">
            <dl className="flex gap-8">
              {STATS.slice(0, 2).map((s) => (
                <div key={s.label} className="flex flex-col-reverse">
                  <dt className="text-xs text-white/60">{s.label}</dt>
                  <dd className="text-2xl font-semibold">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </aside>
    </div>
  );
}
