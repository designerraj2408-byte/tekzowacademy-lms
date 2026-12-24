import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BellRing, CalendarClock, CalendarDays, MessagesSquare, PlayCircle, ShieldCheck, Users, Video } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHero } from "@/features/marketing/components/page-hero";
import { InstructorsSection, StoriesSection } from "@/features/marketing/components/people-sections";
import { Container, CtaBanner, FeatureStrip, IconColumns, SectionTitle } from "@/features/marketing/components/section-parts";
import { pathArt, providerLabel } from "@/features/marketing/format";
import { getPublicUpcomingClasses } from "@/features/marketing/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Live classes",
  description: "Instructor-led live classes on Zoom or Google Meet: ask questions, see demonstrations and get feedback in real time.",
  alternates: { canonical: "/live-classes" },
};

const STRIP = [
  { icon: Users, title: "Interactive Sessions", body: "Learn, ask and discuss in real time" },
  { icon: CalendarClock, title: "Scheduled for You", body: "Date, time and reminders on your dashboard" },
  { icon: Video, title: "Zoom or Google Meet", body: "Join in one click, 15 minutes before the start" },
  { icon: PlayCircle, title: "Recordings", body: "Watch again when your instructor shares one" },
];

const WHY = [
  { icon: MessagesSquare, title: "Get Instant Doubt Clearance", body: "Ask questions and get answers from your instructor." },
  { icon: Users, title: "Learn With Your Batch", body: "Join group discussions and practical demonstrations." },
  { icon: BellRing, title: "Never Miss a Session", body: "You're notified when a class is scheduled, moved or about to start." },
  { icon: ShieldCheck, title: "Enrolled Students Only", body: "Meeting links are shown only to students of that course, and attendance is recorded." },
];

export default function LiveClassesPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Live classes" }]}
        eyebrow="Live Learning"
        title="Interactive Live Classes with"
        accent="Industry Experts"
        description="Join live, instructor-led sessions, ask questions, and gain practical skills that prepare you for real work."
        cutout={{ src: "/brand/art/instructor.webp", width: 1200, height: 800 }}
      >
        <Link href="#upcoming" className={cn(buttonVariants({ size: "lg" }), "shine h-12 rounded-full px-7")}>Explore live classes <ArrowRight aria-hidden="true" /></Link>
        <Link href="/student/live-classes" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-12 rounded-full px-7")}>My live classes</Link>
      </PageHero>
      <Container className="relative z-10 -mt-6"><FeatureStrip items={STRIP} /></Container>

      <section id="upcoming" aria-labelledby="upcoming-title" className="scroll-mt-24 py-14 sm:py-20">
        <Container>
          <SectionTitle id="upcoming-title" title="Upcoming" accent="Live Classes" link={{ href: "/courses?format=live", label: "Find live courses" }} />
          <Suspense fallback={<div className="mt-8 h-56 animate-pulse rounded-2xl bg-muted" />}><Schedule /></Suspense>
        </Container>
      </section>

      <section aria-labelledby="why-title" className="bg-white py-14 sm:py-20">
        <Container className="grid items-center gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-12">
          <div>
            <SectionTitle id="why-title" eyebrow="Why live learning?" title="A More Engaging and" accent="Effective Way to Learn" description="Live classes give you the space to interact, collaborate and learn better together." />
            <IconColumns items={WHY} className="mt-8" />
          </div>
          <div className="relative overflow-hidden rounded-3xl shadow-elevated lg:-skew-x-3">
            <Image src="/brand/home/live-class.webp" alt="A live online class on a laptop screen" width={1100} height={825} sizes="(min-width: 1024px) 460px, 100vw" className="aspect-[4/3] w-full object-cover lg:scale-110 lg:skew-x-3" />
            <span className="absolute top-4 left-5 inline-flex items-center gap-1.5 rounded-full bg-[#d92d20] px-3 py-1 text-xs font-bold text-white"><span className="size-1.5 rounded-full bg-white" aria-hidden="true" />LIVE</span>
          </div>
        </Container>
      </section>

      <Suspense fallback={null}><InstructorsSection /></Suspense>
      <Suspense fallback={null}><StoriesSection className="bg-white" /></Suspense>
      <CtaBanner className="pt-14" title="Join Your Next Live Class" description="Enrol in a live or hybrid course to get the class schedule and join links." primary={{ href: "/courses?format=live", label: "Browse live courses" }} secondary={{ href: "/register", label: "Create free account" }} />
    </>
  );
}

const part = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { ...o, timeZone: "Asia/Kolkata" }).format(new Date(iso));

async function Schedule() {
  const classes = await getPublicUpcomingClasses(8);
  if (!classes.length) {
    return (
      <div className="surface mt-8 flex flex-col items-center gap-3 p-10 text-center">
        <CalendarDays className="size-10 text-brand-blue" strokeWidth={1.5} aria-hidden="true" />
        <p className="font-semibold text-brand-navy-deep">No sessions are scheduled right now</p>
        <p className="max-w-md text-sm text-muted-foreground">New classes appear here as soon as an instructor schedules them. Enrolled students are also notified.</p>
      </div>
    );
  }
  return (
    <ul className="stagger mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {classes.map((c) => (
        <li key={c.id} className="surface hover-lift flex flex-col p-3">
          <span className="relative block aspect-[16/9] overflow-hidden rounded-xl">
            <Image src={pathArt(c.course_title)} alt="" fill sizes="(min-width: 1024px) 290px, 50vw" className="object-cover" />
          </span>
          <div className="relative z-10 -mt-7 flex items-end gap-3 px-2">
            <span className="grid size-16 shrink-0 place-content-center rounded-xl bg-white text-center shadow-elevated">
              <span className="text-2xl leading-none font-bold text-brand-blue">{part(c.starts_at, { day: "numeric" })}</span>
              <span className="mt-0.5 text-[11px] font-medium text-brand-navy-deep">{part(c.starts_at, { month: "short" })}</span>
            </span>
            <p className="pb-0.5 text-xs text-muted-foreground">{part(c.starts_at, { weekday: "short", hour: "numeric", minute: "2-digit" })} IST · {providerLabel(c.meeting_provider)}</p>
          </div>
          <div className="flex flex-1 flex-col px-2 pb-2">
          <h3 className="mt-4 line-clamp-2 font-bold text-brand-navy-deep">{c.title}</h3>
          <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{c.course_title}</p>
          <p className="mt-1 text-xs text-muted-foreground">with {c.instructor_name}</p>
          <div className="mt-auto pt-4"><Link href={`/courses/${c.course_slug}`} className={cn(buttonVariants({ variant: "outline" }), "w-full rounded-full border-transparent bg-accent")}><Video aria-hidden="true" /> View course</Link></div>
          </div>
        </li>
      ))}
    </ul>
  );
}
