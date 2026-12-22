import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpenCheck,
  Bot,
  Box,
  Briefcase,
  CheckCircle2,
  Clapperboard,
  Cloud,
  Code2,
  FolderKanban,
  Gamepad2,
  GraduationCap,
  Layers,
  Lightbulb,
  Megaphone,
  Palette,
  PenTool,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/states/states";
import { CourseCard, CourseCardSkeleton } from "@/features/courses/components/course-card";
import { getActiveCategories, getLatestCourses } from "@/features/courses/queries";
import { FEATURES, PARTNERS, STATS, TESTIMONIALS, WHY_CHOOSE } from "@/features/marketing/site-content";
import { cn } from "@/lib/utils";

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
  { icon: BookOpenCheck, title: "Learn step by step", body: "Structured modules with video lessons, notes, resources and quizzes — at your pace." },
  { icon: FolderKanban, title: "Build real projects", body: "Apply each skill in assignments and projects reviewed by your mentors." },
  { icon: Award, title: "Get certified", body: "Complete the course to earn a certificate anyone can verify online." },
];

const FAQ = [
  { q: "How do I access a course after enrolling?", a: "Log in and open My Learning from your dashboard. Your progress is saved so you can continue exactly where you left off." },
  { q: "Can I learn on my phone?", a: "Yes. The platform works in any modern browser on desktop, tablet and mobile, and you can install it as an app." },
  { q: "Which course should I start with?", a: "Each course shows its level and prerequisites. If you're new to a subject, filter the catalogue by Beginner or contact us for guidance." },
  { q: "Do I get a certificate?", a: "Yes. When you complete every required lesson you can claim a certificate with a unique ID that employers can verify on our website." },
  { q: "Are there live classes?", a: "Live and hybrid courses include scheduled sessions with your instructor. Upcoming classes appear on your dashboard with a join button." },
];

function SectionHeading({ eyebrow, title, description, align = "left", id }: { eyebrow?: string; title: string; description?: string; align?: "left" | "center"; id?: string }) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h2 id={id} className="mt-3 text-[1.75rem] leading-tight font-semibold text-foreground sm:text-[2rem]">{title}</h2>
      {description ? <p className="mt-3 text-base leading-relaxed text-muted-foreground">{description}</p> : null}
    </div>
  );
}

const EXPERIENCE = [
  { title: "Live classes with mentors", body: "Join scheduled sessions from your dashboard, ask questions and learn alongside your batch.", image: "/brand/home/live-class.webp", alt: "Laptop showing a live online class with a mentor and students" },
  { title: "Learn at your own pace", body: "Video lessons that resume where you stopped, with notes, bookmarks and downloadable resources.", image: "/brand/home/study-flatlay.webp", alt: "Study desk with a laptop playing a lesson, notes and a phone showing progress" },
  { title: "Earn a verifiable certificate", body: "Finish every lesson and get a certificate anyone can verify online with its ID.", image: "/brand/home/certificate.webp", alt: "Graduate holding a framed certificate" },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b bg-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_85%_-10%,rgba(26,199,251,0.10),transparent_60%),radial-gradient(40rem_24rem_at_0%_110%,rgba(65,118,186,0.07),transparent_60%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#e8edf4_1px,transparent_1px),linear-gradient(to_bottom,#e8edf4_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top_right,black_10%,transparent_60%)] bg-[size:48px_48px] opacity-60" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:px-8 lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1 text-xs font-medium text-muted-foreground shadow-card">
              <BadgeCheck className="size-3.5 text-brand-blue-deep" aria-hidden="true" />
              ISO certified · 60+ industry partners
            </p>
            <h1 className="mt-6 text-[2.125rem] leading-[1.12] font-semibold tracking-tight text-foreground sm:text-[2.75rem] xl:text-[3rem]">
              Learn from the best.{" "}
              <span className="text-brand-blue-deep">Land your first job</span> with confidence.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Career-focused courses in development, design, cyber security and marketing — taught by industry mentors, with
              hands-on projects and certificates that employers can verify.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/courses" className={buttonVariants({ size: "lg" })}>
                Explore courses <ArrowRight aria-hidden="true" />
              </Link>
              <Link href="/register" className={buttonVariants({ size: "lg", variant: "outline" })}>
                Get started free
              </Link>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t pt-6">
              {STATS.slice(0, 3).map((s) => (
                <div key={s.label}>
                  <dt className="text-xs text-muted-foreground">{s.label}</dt>
                  <dd className="mt-1 text-xl font-semibold text-foreground tabular-nums sm:text-2xl">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            <div className="animate-in-up relative overflow-hidden rounded-2xl bg-brand-navy shadow-elevated">
              <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(26,199,251,0.35),transparent_55%)]" />
              <div aria-hidden="true" className="absolute -right-16 -bottom-16 size-72 rounded-full border-[28px] border-brand-cyan/15" />
              <div className="relative flex justify-center px-6 pt-8">
                <Image src="/brand/home/hero-students.webp" alt="Two smiling Tekzow Academy students holding a laptop and notebooks" width={900} height={1050} priority className="h-auto w-[78%] max-w-sm" sizes="(min-width: 1024px) 400px, 70vw" />
              </div>
            </div>
            <div className="animate-float absolute top-1/3 -left-4 hidden size-28 overflow-hidden rounded-full border-4 border-white bg-[#e6f7fe] shadow-elevated sm:block lg:-left-10 lg:size-32">
              <Image src="/brand/home/hero-float.webp" alt="" width={360} height={360} className="size-full object-cover object-top" sizes="128px" />
            </div>
            <div className="surface absolute -bottom-5 -left-3 flex items-center gap-3 px-4 py-3 shadow-elevated sm:-left-6">
              <span className="grid size-10 place-items-center rounded-xl bg-success/10 text-success"><Award className="size-5" aria-hidden="true" /></span>
              <div>
                <p className="text-sm font-semibold text-foreground">Verified certificates</p>
                <p className="text-xs text-muted-foreground">On every completed course</p>
              </div>
            </div>
            <div className="surface absolute -top-4 -right-2 hidden items-center gap-3 px-4 py-3 shadow-elevated sm:flex">
              <span className="grid size-10 place-items-center rounded-xl bg-accent text-brand-blue-deep"><Users className="size-5" aria-hidden="true" /></span>
              <div>
                <p className="text-sm font-semibold text-foreground">100+ mentors</p>
                <p className="text-xs text-muted-foreground">From industry</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust: partners */}
      <section aria-labelledby="partners-title" className="border-b bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="partners-title" className="text-center text-sm font-medium text-muted-foreground">
            Trusted by skill-development bodies and technology partners
          </h2>
          <ul className="mt-8 grid grid-cols-3 items-center gap-x-6 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
            {PARTNERS.map((p) => (
              <li key={p.src} className="flex justify-center">
                <Image src={p.src} alt={p.name} width={300} height={300} className="h-14 w-auto object-contain opacity-80 grayscale transition hover:opacity-100 hover:grayscale-0" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Categories */}
      <section id="categories" aria-labelledby="categories-title" className="scroll-mt-20 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading id="categories-title" eyebrow="Categories" title="Explore popular categories" description="Pick a field and find courses designed around the skills employers hire for." />
            <Link href="/courses" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue-deep hover:text-brand-navy">
              Browse all <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <Suspense fallback={<TileSkeleton count={8} />}>
            <Categories />
          </Suspense>
        </div>
      </section>

      {/* Featured courses */}
      <section aria-labelledby="latest-title" className="border-y bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading id="latest-title" eyebrow="Featured courses" title="Find your right learning path" description="Start today and build skills for an ever-evolving tech world." />
            <Link href="/courses" className={cn(buttonVariants({ variant: "outline" }), "self-start sm:self-auto")}>
              View all courses <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <Suspense
            fallback={
              <div className="stagger mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }, (_, i) => <CourseCardSkeleton key={i} />)}
              </div>
            }
          >
            <LatestCourses />
          </Suspense>
        </div>
      </section>

      {/* Why choose */}
      <section aria-labelledby="why-title" className="py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
          <div className="grid grid-cols-5 gap-4">
            <Image src="/brand/why-1.png" alt="Tekzow Academy classroom training" width={340} height={349} className="col-span-3 h-full w-full rounded-2xl object-cover" />
            <div className="col-span-2 grid content-end gap-4">
              <div className="surface p-4">
                <p className="text-2xl font-semibold text-foreground">9,000+</p>
                <p className="text-xs text-muted-foreground">Satisfied students</p>
              </div>
              <Image src="/brand/why-2.png" alt="Students at a Tekzow workshop" width={267} height={198} className="w-full rounded-2xl object-cover" />
            </div>
          </div>
          <div>
            <SectionHeading
              id="why-title"
              eyebrow="Why Tekzow Academy"
              title="Practical learning that leads somewhere"
              description="Tekzow Academy bridges the gap between learning and employment with expert-led training, hands-on labs and industry-relevant certification."
            />
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {WHY_CHOOSE.map((w) => (
                <li key={w} className="flex items-center gap-3 text-sm font-medium text-foreground">
                  <CheckCircle2 className="size-5 shrink-0 text-brand-blue-deep" aria-hidden="true" />
                  {w}
                </li>
              ))}
            </ul>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {FEATURES.map((f, i) => {
                const Icon = FEATURE_ICONS[i] ?? Lightbulb;
                return (
                  <div key={f.title} className="surface p-4">
                    <Icon className="size-5 text-brand-blue-deep" aria-hidden="true" />
                    <p className="mt-3 text-sm font-semibold text-foreground">{f.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{f.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* How it works + benefits (navy band) */}
      <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-20 bg-brand-navy py-16 text-white sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.08em] text-brand-cyan uppercase">How learning works</p>
            <h2 id="how-title" className="mt-3 text-[1.75rem] leading-tight font-semibold sm:text-[2rem]">From first lesson to certificate in four steps</h2>
          </div>
          <ul className="stagger mt-12 grid gap-4 md:grid-cols-3">
            {EXPERIENCE.map((e) => (
              <li key={e.title} className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image src={e.image} alt={e.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                </div>
                <div className="p-5">
                  <h3 className="font-semibold">{e.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/65">{e.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <div className="flex items-center justify-between">
                  <span className="grid size-10 place-items-center rounded-xl bg-brand-cyan/15 text-brand-cyan">
                    <s.icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-white/40 tabular-nums">0{i + 1}</span>
                </div>
                <h3 className="mt-5 font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">{s.body}</p>
              </li>
            ))}
          </ol>
          <dl className="mt-14 grid grid-cols-2 gap-8 border-t border-white/10 pt-10 lg:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="flex flex-col-reverse">
                <dt className="mt-1 text-sm text-white/60">{s.label}</dt>
                <dd className="text-3xl font-semibold text-white tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Testimonials */}
      <section aria-labelledby="testimonials-title" className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading id="testimonials-title" eyebrow="Student stories" title="What our learners say" align="center" />
          <ul className="mt-12 columns-1 gap-5 sm:columns-2 lg:columns-3">
            {TESTIMONIALS.map((t) => (
              <li key={t.name} className="surface mb-5 break-inside-avoid p-6">
                <figure>
                  <blockquote className="text-[0.9375rem] leading-relaxed text-foreground">&ldquo;{t.quote}&rdquo;</blockquote>
                  <figcaption className="mt-5 flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-full bg-accent text-xs font-semibold text-brand-blue-deep" aria-hidden="true">
                      {t.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-foreground">{t.name}</span>
                      <span className="block text-xs text-muted-foreground">{t.role}</span>
                    </span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-title" className="border-t bg-white py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.6fr] lg:px-8">
          <div>
            <SectionHeading id="faq-title" eyebrow="FAQ" title="Questions, answered" description="Can't find what you're looking for?" />
            <Link href="/contact" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-blue-deep hover:text-brand-navy">
              Contact our team <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <Accordion className="surface px-5">
            {FAQ.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="py-4 text-[0.9375rem] font-medium">{f.q}</AccordionTrigger>
                <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl bg-brand-navy text-white">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_85%_30%,rgba(26,199,251,0.28),transparent_50%)]" />
          <div className="relative grid items-center gap-8 md:grid-cols-[1.3fr_1fr]">
            <div className="p-8 sm:p-12">
              <h2 className="text-[1.75rem] leading-tight font-semibold sm:text-[2rem]">Master skills that matter.</h2>
              <p className="mt-3 max-w-md text-white/70">Join thousands of learners building careers with Tekzow Academy. Create your free account in under a minute.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/register" className={buttonVariants({ size: "lg", variant: "brand" })}>
                  Get started free <ArrowRight aria-hidden="true" />
                </Link>
                <Link href="/courses" className={cn(buttonVariants({ size: "lg", variant: "ghost" }), "text-white hover:bg-white/10 hover:text-white")}>
                  Browse courses
                </Link>
              </div>
            </div>
            <Image src="/brand/cta.png" alt="" width={360} height={420} className="mx-auto hidden h-72 w-auto self-end object-contain md:block" />
          </div>
        </div>
      </section>
    </>
  );
}

async function Categories() {
  const categories = await getActiveCategories();
  if (categories.length === 0) return <EmptyState className="mt-10" title="Categories coming soon" />;
  return (
    <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {categories.map((c) => {
        const Icon = CATEGORY_ICONS[c.slug] ?? Layers;
        return (
          <li key={c.id}>
            <Link
              href={`/courses?category=${c.slug}`}
              className="group surface flex h-full items-center gap-3 p-4 transition-[box-shadow,border-color] hover:border-brand-blue/40 hover:shadow-raised focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none sm:p-5"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-brand-blue-deep transition-colors group-hover:bg-brand-navy group-hover:text-brand-cyan">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 text-sm font-medium text-foreground">{c.name}</span>
              <ArrowRight className="ml-auto hidden size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 sm:block" aria-hidden="true" />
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
    return <EmptyState className="mt-10" title="Courses are on their way" description="New courses will appear here as soon as they're published." />;
  }
  return (
    <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {courses.map((c, i) => (
        <CourseCard key={c.id} course={c} priority={i < 3} />
      ))}
    </div>
  );
}

function TileSkeleton({ count }: { count: number }) {
  return (
    <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="surface h-[4.5rem] animate-pulse bg-muted/60" />
      ))}
    </div>
  );
}
