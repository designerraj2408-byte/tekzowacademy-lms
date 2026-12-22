import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  Code2,
  FolderKanban,
  Megaphone,
  Palette,
  PenTool,
  Search,
  ShieldCheck,
  Sparkles,
  Box,
  Clapperboard,
  Gamepad2,
  Layers,
  BadgeCheck,
  Briefcase,
  Cloud,
  Bot,
  UserRound,
  CheckCircle2,
  Quote,
  GraduationCap,
  Lightbulb,
  Users,
  type LucideIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/states/states";
import { CourseCard } from "@/features/courses/components/course-card";
import { getActiveCategories, getLatestCourses } from "@/features/courses/queries";
import { cn } from "@/lib/utils";
import { FEATURES, PARTNERS, STATS, TESTIMONIALS, WHY_CHOOSE } from "@/features/marketing/site-content";

export const metadata: Metadata = {
  title: { absolute: "Tekzow Academy | Skill Development & Career-Oriented Courses" },
  description:
    "Learn from the best and land your first job with confidence. Expert-led courses in full stack development, ethical hacking, digital marketing, graphic design and more.",
  alternates: { canonical: "/" },
};

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "full-stack-development": Code2,
  "digital-marketing": Megaphone,
  "graphic-design": Palette,
  "ui-ux-design": PenTool,
  "3d-design": Box,
  vfx: Clapperboard,
  "game-development": Gamepad2,
  "ethical-hacking": ShieldCheck,
  business: Briefcase,
  "cloud-computing": Cloud,
  robotics: Bot,
  "personality-development": UserRound,
};
const FEATURE_ICONS = [GraduationCap, Users, Lightbulb];

const STEPS = [
  { icon: Search, title: "Choose your course", body: "Browse by category and level, compare syllabi and pick the path that fits your goals." },
  { icon: BookOpenCheck, title: "Learn step by step", body: "Work through structured modules with video lessons, notes, resources and quizzes." },
  { icon: FolderKanban, title: "Build real projects", body: "Apply each skill in assignments and projects reviewed by your mentors." },
];


const FAQ = [
  {
    q: "How do I access a course after enrolling?",
    a: "Log in and open My Courses from your dashboard. Your progress is saved so you can continue where you left off.",
  },
  {
    q: "Can I learn on my phone?",
    a: "Yes. The platform works in any modern browser on desktop, tablet and mobile.",
  },
  {
    q: "Which course should I start with?",
    a: "Each course shows its level and prerequisites. If you're new to a subject, filter the catalogue by Beginner.",
  },
  {
    q: "How do I get help while learning?",
    a: "Use course discussions and assignment feedback, or contact support from your dashboard.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden bg-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_80%_30%,rgba(26,199,251,0.16),transparent_55%),radial-gradient(circle_at_10%_90%,rgba(65,118,186,0.10),transparent_45%)]"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div>
            <p className="text-sm font-semibold tracking-[0.2em] text-brand-blue-deep uppercase">Welcome to</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-brand-navy sm:text-5xl lg:text-6xl">
              Tekzow <span className="text-brand-blue-deep">Academy</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground sm:text-xl">
              Learn from the best, land your first job with confidence!
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/courses" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
                Find courses
                <ArrowRight aria-hidden="true" />
              </Link>
              <Link href="/register" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5")}>
                Join now
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-1.5"><BadgeCheck className="size-4 text-brand-blue-deep" aria-hidden="true" />ISO certified</li>
              <li className="flex items-center gap-1.5"><Users className="size-4 text-brand-blue-deep" aria-hidden="true" />12,487+ enrolled learners</li>
              <li className="flex items-center gap-1.5"><Briefcase className="size-4 text-brand-blue-deep" aria-hidden="true" />60+ partner companies</li>
            </ul>
          </div>
          <div className="relative mx-auto flex w-full max-w-md items-end justify-center gap-4 lg:max-w-none">
            <div aria-hidden="true" className="absolute bottom-0 left-1/2 h-4/5 w-4/5 -translate-x-1/2 rounded-[2.5rem] bg-brand-navy" />
            <Image src="/brand/hero-1.png" alt="Smiling Tekzow Academy student holding books" width={318} height={512} priority className="relative z-10 h-auto w-[44%]" />
            <Image src="/brand/hero-2.png" alt="Tekzow Academy learner pointing to courses" width={295} height={372} priority className="relative z-10 mb-6 h-auto w-[42%]" />
          </div>
        </div>
      </section>

      <section aria-labelledby="partners-title" className="border-y bg-white py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-center text-xs font-semibold tracking-[0.2em] text-brand-blue-deep uppercase">Our partners</p>
          <h2 id="partners-title" className="mt-1 text-center text-lg font-semibold text-brand-navy">
            Connected with 60+ companies and skill-development bodies
          </h2>
          <ul className="mt-6 grid grid-cols-3 items-center gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {PARTNERS.map((p) => (
              <li key={p.src} className="flex items-center justify-center">
                <Image src={p.src} alt={p.name} width={300} height={300} className="h-20 w-auto object-contain" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="about" aria-labelledby="about-title" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div className="relative">
            <Image src="/brand/about.png" alt="Tekzow Academy students in a hands-on lab session" width={362} height={365} className="h-auto w-full max-w-md rounded-2xl object-cover shadow-sm" />
            <div className="absolute -bottom-5 left-6 rounded-xl bg-brand-navy px-5 py-3 text-white shadow-lg sm:left-auto sm:right-6 lg:right-10">
              <p className="text-2xl font-bold text-brand-cyan">12,487+</p>
              <p className="text-xs text-white/80">Enrolled learners</p>
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-brand-blue-deep uppercase">Who we are</p>
            <h2 id="about-title" className="mt-2 text-3xl font-bold tracking-tight text-brand-navy sm:text-4xl">
              Tekzow Academy: empowering future innovators
            </h2>
            <p className="mt-4 text-muted-foreground">
              Tekzow Academy equips students with in-demand skills through expert-led courses, hands-on training and
              industry-relevant infrastructure. From Full Stack Development to Ethical Hacking, Digital Marketing to
              Graphic Design, we push boundaries and help learners unlock their full potential.
            </p>
            <p className="mt-3 text-muted-foreground">
              With a strong commitment to career growth, we bridge the gap between learning and employment. Our
              certification programmes and free market-trend workshops keep students ahead in an evolving job market.
            </p>
            <div className="mt-6 flex items-start gap-3 rounded-xl border bg-card p-4">
              <BadgeCheck className="mt-0.5 size-6 shrink-0 text-brand-blue-deep" aria-hidden="true" />
              <div>
                <p className="font-semibold">ISO certified</p>
                <p className="text-sm text-muted-foreground">
                  Learn directly from expert instructors with personalised guidance and real-time feedback.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Tekzow Academy in numbers" className="bg-brand-navy py-12 text-white">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 text-center sm:px-6 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label}>
              <dt className="sr-only">{s.label}</dt>
              <dd className="text-3xl font-bold text-brand-cyan sm:text-4xl">{s.value}</dd>
              <dd className="mt-1 text-sm text-white/75">{s.label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="categories" aria-labelledby="categories-title" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-semibold tracking-[0.2em] text-brand-blue-deep uppercase">Course categories</p>
          <h2 id="categories-title" className="mt-2 text-2xl font-bold tracking-tight text-brand-navy sm:text-3xl">
            Top categories you want to learn
          </h2>
          <Suspense fallback={<GridSkeleton count={8} className="h-24" />}>
            <Categories />
          </Suspense>
        </div>
      </section>

      <section aria-labelledby="latest-title" className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="latest-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Find your right learning path
              </h2>
              <p className="mt-2 text-muted-foreground">
                Start your journey today and gain the skills to succeed in the ever-evolving tech world.
              </p>
            </div>
            <Link href="/courses" className="text-sm font-medium text-brand-blue-deep hover:underline">
              View all courses
            </Link>
          </div>
          <Suspense fallback={<GridSkeleton count={3} className="h-80" />}>
            <LatestCourses />
          </Suspense>
        </div>
      </section>

      <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="how-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            How it works
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-xl border bg-card p-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-lg bg-brand-navy text-brand-cyan">
                    <s.icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-muted-foreground">Step {i + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="features-title" className="bg-brand-navy py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="features-title" className="sr-only">What you get</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {FEATURES.map((f, i) => {
              const Icon = FEATURE_ICONS[i] ?? Sparkles;
              return (
                <div key={f.title} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                  <span className="grid size-11 place-items-center rounded-xl bg-brand-cyan text-brand-navy">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-white/70">{f.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section aria-labelledby="why-title" className="py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-brand-blue-deep uppercase">Why choose Tekzow Academy</p>
            <h2 id="why-title" className="mt-2 text-3xl font-bold tracking-tight text-brand-navy sm:text-4xl">
              Your path to creative excellence
            </h2>
            <p className="mt-4 text-muted-foreground">
              A transformative learning experience to unleash your creative potential and master digital skills, in
              the classroom and online.
            </p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {WHY_CHOOSE.map((w) => (
                <li key={w} className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="size-5 text-brand-blue-deep" aria-hidden="true" />
                  {w}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-muted-foreground">
              <span className="text-2xl font-bold text-brand-navy">9,000+</span> satisfied students
            </p>
          </div>
          <div className="grid grid-cols-5 gap-4">
            <Image src="/brand/why-1.png" alt="Tekzow Academy classroom training session" width={340} height={349} className="col-span-3 h-full w-full rounded-2xl object-cover" />
            <Image src="/brand/why-2.png" alt="Students practising on laptops at a Tekzow workshop" width={267} height={198} className="col-span-2 self-end rounded-2xl object-cover" />
          </div>
        </div>
      </section>

      <section aria-labelledby="testimonials-title" className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="testimonials-title" className="text-center text-2xl font-bold tracking-tight text-brand-navy sm:text-3xl">
            What our students say
          </h2>
          <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <li key={t.name} className="flex flex-col rounded-2xl border bg-background p-6">
                <Quote className="size-6 text-brand-cyan" aria-hidden="true" />
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed">{t.quote}</blockquote>
                <p className="mt-4 font-semibold text-brand-navy">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.role}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="faq-title" className="py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 id="faq-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Frequently asked questions
          </h2>
          <div className="mt-6 divide-y rounded-xl border bg-card">
            {FAQ.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="cursor-pointer list-none font-medium marker:hidden focus-visible:outline-none">
                  <span className="flex items-center justify-between gap-4">
                    {f.q}
                    <span aria-hidden="true" className="text-muted-foreground transition-transform group-open:rotate-45">
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6">
        <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-6 overflow-hidden rounded-3xl bg-brand-navy px-6 pt-10 text-white md:flex-row md:items-end md:px-12">
          <div className="pb-10 md:flex-1">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Master skills that matter.</h2>
            <p className="mt-2 max-w-lg text-white/75">
              Learn from industry experts and gain real-world skills. Tekzow Academy — where careers take flight.
            </p>
            <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "mt-6 h-11 bg-brand-cyan px-5 text-brand-navy hover:bg-brand-cyan/90")}>
              Start learning today
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <Image src="/brand/cta.png" alt="" width={399} height={543} className="h-auto w-48 md:w-60" />
        </div>
      </section>
    </>
  );
}

async function Categories() {
  const categories = await getActiveCategories();
  if (categories.length === 0) {
    return <EmptyState className="mt-8" title="Categories coming soon" />;
  }
  return (
    <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
      {categories.map((c) => {
        const Icon = CATEGORY_ICONS[c.slug] ?? Layers;
        return (
          <li key={c.id}>
            <Link
              href={`/courses?category=${c.slug}`}
              className="flex h-full items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-brand-cyan focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-brand-blue-deep">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="text-sm font-medium">{c.name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

async function LatestCourses() {
  const courses = await getLatestCourses(6);
  if (courses.length === 0) {
    return (
      <EmptyState
        className="mt-8"
        title="Courses are on their way"
        description="New courses will appear here as soon as they're published."
      />
    );
  }
  return (
    <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {courses.map((c, i) => (
        <CourseCard key={c.id} course={c} priority={i < 3} />
      ))}
    </div>
  );
}

function GridSkeleton({ count, className }: { count: number; className: string }) {
  return (
    <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={cn("animate-pulse rounded-xl bg-muted", className)} />
      ))}
    </div>
  );
}
