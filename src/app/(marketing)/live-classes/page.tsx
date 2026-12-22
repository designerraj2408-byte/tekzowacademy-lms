import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BellRing, CalendarClock, CheckCircle2, MessagesSquare, PlayCircle, ShieldCheck, Video } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { LiveClassPreview } from "@/features/marketing/components/live-class-preview";
import { PageHero } from "@/features/marketing/components/page-hero";
import { getPublicUpcomingClasses } from "@/features/marketing/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Live classes",
  description: "Instructor-led live classes on Zoom or Google Meet: ask questions, see demonstrations and get feedback in real time.",
  alternates: { canonical: "/live-classes" },
};

const FEATURES = [
  { icon: CalendarClock, title: "Scheduled sessions", body: "Every class has a date, time (IST) and duration on your dashboard calendar." },
  { icon: Video, title: "Zoom or Google Meet", body: "Join with one click from your dashboard. The button opens 15 minutes before the start." },
  { icon: MessagesSquare, title: "Real-time questions", body: "Ask questions, see practical demonstrations and join group discussions." },
  { icon: BellRing, title: "Reminders", body: "You're notified when a class is scheduled, moved or about to start." },
  { icon: PlayCircle, title: "Recordings", body: "When your instructor shares a recording, it appears on the class after it ends." },
  { icon: ShieldCheck, title: "Enrolled students only", body: "Meeting links are only shown to students enrolled in that course, and attendance is recorded." },
];

export default function LiveClassesPage() {
  return (
    <>
      <PageHero eyebrow="Live classes" title="Learn live with expert trainers" description="Instructor-led sessions alongside recorded lessons. Ask questions, practise with your trainer and get feedback in real time." image="/brand/home/live-class.webp">
        <Link href="/courses?format=live" className={cn(buttonVariants({ size: "lg" }), "shine h-12 px-6")}>Find live courses <ArrowRight aria-hidden="true" /></Link>
        <Link href="/student/live-classes" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-12 bg-white px-6")}>My live classes</Link>
      </PageHero>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.3fr_1fr] lg:px-8">
        <div>
          <h2 className="text-xl font-semibold text-foreground">How live classes work</h2>
          <ul className="stagger mt-6 grid gap-4 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f.title} className="surface flex gap-4 p-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-brand-blue"><f.icon className="size-5" aria-hidden="true" /></span>
                <div>
                  <p className="text-sm font-semibold text-foreground">{f.title}</p>
                  <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">{f.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="surface mt-8 grid overflow-hidden sm:grid-cols-[1fr_1.2fr]">
            <div className="relative min-h-48"><Image src="/brand/home/study-flatlay.webp" alt="" fill sizes="(min-width: 640px) 30vw, 100vw" className="object-cover" /></div>
            <div className="p-6">
              <p className="text-sm font-semibold text-foreground">Prefer your own pace?</p>
              <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
                {["Recorded lessons available 24/7", "Resume exactly where you stopped", "Downloadable resources and notes"].map((x) => (
                  <li key={x} className="flex items-center gap-2"><CheckCircle2 className="size-4 text-success" aria-hidden="true" />{x}</li>
                ))}
              </ul>
              <Link href="/courses?format=self_paced" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-blue">Self-paced courses <ArrowRight className="size-4" aria-hidden="true" /></Link>
            </div>
          </div>
        </div>
        <div>
          <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
            <Schedule />
          </Suspense>
        </div>
      </div>
    </>
  );
}

async function Schedule() {
  const classes = await getPublicUpcomingClasses(5);
  return <LiveClassPreview classes={classes} />;
}
