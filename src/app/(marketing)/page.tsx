import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  Code2,
  FolderKanban,
  Megaphone,
  MessagesSquare,
  Palette,
  PenTool,
  Search,
  ShieldCheck,
  Sparkles,
  Box,
  Clapperboard,
  Gamepad2,
  Layers,
  type LucideIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/states/states";
import { CourseCard } from "@/features/courses/components/course-card";
import { getActiveCategories, getLatestCourses } from "@/features/courses/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: "Tekzow Academy – Learn. Build. Get Hired." },
  description:
    "Career-focused courses in development, design, marketing and security, with hands-on projects, assessments and mentor support.",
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
};

const STEPS = [
  { icon: Search, title: "Choose your course", body: "Browse by category and level, compare syllabi and pick the path that fits your goals." },
  { icon: BookOpenCheck, title: "Learn step by step", body: "Work through structured modules with video lessons, notes, resources and quizzes." },
  { icon: FolderKanban, title: "Build real projects", body: "Apply each skill in assignments and projects reviewed by your mentors." },
];

const APPROACH = [
  { icon: Layers, title: "Beginner to professional", body: "Clear levels so you know where to start and what comes next." },
  { icon: FolderKanban, title: "Project-based learning", body: "Assignments and projects built into every course, not bolted on." },
  { icon: MessagesSquare, title: "Mentor support", body: "Ask questions, get feedback on submissions and join live sessions." },
  { icon: Sparkles, title: "Learn anywhere", body: "A responsive platform that works on your laptop, tablet or phone." },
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
          className="absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(circle_at_70%_40%,rgba(26,199,251,0.18),transparent_60%)] lg:block"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <p className="text-sm font-semibold tracking-wide text-brand-blue-deep uppercase">Tekzow Academy</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Learn. Build. <span className="text-brand-blue-deep">Get Hired.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Structured, project-based courses with mentor support, from your first lesson to your first role.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/courses" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
              Explore courses
              <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/register" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5")}>
              Create free account
            </Link>
          </div>
        </div>
      </section>

      <section id="categories" aria-labelledby="categories-title" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="categories-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Explore by category
          </h2>
          <p className="mt-2 text-muted-foreground">Find the skills you want to build.</p>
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
                Latest courses
              </h2>
              <p className="mt-2 text-muted-foreground">Newly published on Tekzow Academy.</p>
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

      <section aria-labelledby="approach-title" className="bg-brand-navy py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="approach-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Built around how you learn
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {APPROACH.map((a) => (
              <div key={a.title}>
                <a.icon className="size-6 text-brand-cyan" aria-hidden="true" />
                <h3 className="mt-3 font-semibold">{a.title}</h3>
                <p className="mt-1.5 text-sm text-white/70">{a.body}</p>
              </div>
            ))}
          </div>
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

      <section className="bg-white py-16">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 rounded-2xl px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Ready to start learning?</h2>
            <p className="mt-1 text-muted-foreground">Create your account and explore the catalogue.</p>
          </div>
          <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
            Get started
          </Link>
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
