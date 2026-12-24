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
  BrainCircuit,
  Briefcase,
  CheckCircle2,
  Clapperboard,
  Cloud,
  Code2,
  Compass,
  FileCheck2,
  FileCode2,
  FolderKanban,
  Gamepad2,
  Hammer,
  Megaphone,
  MessagesSquare,
  MonitorPlay,
  Palette,
  PenTool,
  Presentation,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { CourseCardSkeleton } from "@/features/courses/components/course-card";
import { getActiveCategories } from "@/features/courses/queries";
import { FeaturedCourses } from "@/features/marketing/components/featured-courses";
import { LiveClassPreview } from "@/features/marketing/components/live-class-preview";
import {
  getCategoryCourseCounts,
  getFeaturedCourses,
  getLearningPaths,
  getPlatformCounts,
  getPublicUpcomingClasses,
} from "@/features/marketing/queries";
import { PARTNERS } from "@/features/marketing/site-content";
import { getSiteSettings } from "@/features/settings/queries";
import { InstructorsSection, StoriesSection } from "@/features/marketing/components/people-sections";
import { HeroShapes } from "@/features/marketing/components/page-hero";
import { Container, CtaBanner, FeatureTile, SectionTitle } from "@/features/marketing/components/section-parts";
import { pathArt } from "@/features/marketing/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: "Tekzow Academy | Learn Skills. Build Your Future." },
  description:
    "Learn industry-ready skills through expert-led training, live classes, recorded lessons and practical projects in development, design, cyber security, marketing, AI and more.",
  alternates: { canonical: "/" },
};

const CATEGORY_META: Record<string, { icon: LucideIcon; tone: string; blurb: string }> = {
  "full-stack-development": { icon: Code2, tone: "bg-blue-50 text-blue-600", blurb: "Build complete web apps with React, Node.js, databases and deployment." },
  "digital-marketing": { icon: Megaphone, tone: "bg-orange-50 text-orange-600", blurb: "SEO, social media, ads and analytics that grow real brands." },
  "graphic-design": { icon: Palette, tone: "bg-pink-50 text-pink-600", blurb: "Photoshop, Illustrator, typography and branding for print and web." },
  "ui-ux-design": { icon: PenTool, tone: "bg-violet-50 text-violet-600", blurb: "Research, wireframe and prototype products in Figma." },
  "ethical-hacking": { icon: ShieldCheck, tone: "bg-emerald-50 text-emerald-600", blurb: "Networking, Linux, web security and hands-on ethical hacking labs." },
  "3d-design": { icon: Box, tone: "bg-amber-50 text-amber-600", blurb: "Model, texture, light and render in Blender." },
  "game-development": { icon: Gamepad2, tone: "bg-indigo-50 text-indigo-600", blurb: "Create playable games with Unity and C#." },
  vfx: { icon: Clapperboard, tone: "bg-rose-50 text-rose-600", blurb: "After Effects, compositing and motion graphics." },
  "artificial-intelligence": { icon: BrainCircuit, tone: "bg-cyan-50 text-cyan-700", blurb: "AI fundamentals, machine learning basics and generative AI tools." },
  "python-programming": { icon: FileCode2, tone: "bg-yellow-50 text-yellow-700", blurb: "Python from fundamentals to automation and real projects." },
  "cloud-computing": { icon: Cloud, tone: "bg-sky-50 text-sky-600", blurb: "Cloud platforms, deployment and modern infrastructure." },
  robotics: { icon: Bot, tone: "bg-teal-50 text-teal-600", blurb: "Robotics, electronics and emerging technologies." },
  business: { icon: Briefcase, tone: "bg-slate-100 text-slate-700", blurb: "Business, entrepreneurship and management skills." },
  "personality-development": { icon: UserRound, tone: "bg-fuchsia-50 text-fuchsia-600", blurb: "Communication, confidence and workplace skills." },
};

const BENEFITS = [
  { icon: MonitorPlay, title: "Live & Recorded Classes", body: "Attend live sessions or learn from recorded lessons anytime." },
  { icon: Hammer, title: "Hands-on Projects", body: "Practise with assignments and portfolio projects your mentors review." },
  { icon: Users, title: "Industry Mentors", body: "Learn from trainers who work in the fields they teach." },
  { icon: Briefcase, title: "Career Support", body: "Guidance on resumes, portfolios and interview preparation." },
  { icon: Award, title: "Verified Certificates", body: "Each certificate has an ID that anyone can check online." },
];

const STEPS = [
  { icon: Search, title: "Choose your course", body: "Explore categories and select your preferred programme." },
  { icon: MonitorPlay, title: "Start learning", body: "Attend live classes or access recorded lessons anytime." },
  { icon: FolderKanban, title: "Build real projects", body: "Complete assignments, practical tasks and portfolio projects." },
  { icon: Award, title: "Earn your certificate", body: "Complete your programme and receive your course certificate." },
];

const SELF_PACED = ["Watch recorded lessons", "Learn at your own speed", "Access courses 24/7", "Download course resources", "Complete quizzes and assignments", "Revisit lessons anytime"];
const LIVE = ["Attend scheduled live sessions", "Interact with expert trainers", "Ask questions in real time", "Join practical demonstrations", "Take part in group discussions", "Receive feedback from instructors"];

const CAREER = [
  { icon: FileCheck2, title: "Resume building" },
  { icon: MessagesSquare, title: "Interview preparation" },
  { icon: Presentation, title: "Portfolio development" },
  { icon: Compass, title: "Career counselling" },
  { icon: Briefcase, title: "Internship guidance" },
  { icon: Sparkles, title: "Job opportunity updates" },
  { icon: Hammer, title: "Industry project experience" },
];

const FAQ = [
  { q: "How do I enrol in a course?", a: "Open any course, choose Enrol now, and sign in or create a free account. Free courses start immediately; paid courses go through secure checkout first." },
  { q: "Are courses available online?", a: "Yes. Every course is available online through your student dashboard on desktop, tablet and mobile." },
  { q: "Do you provide live classes?", a: "Live and hybrid courses include scheduled sessions with your instructor. Upcoming classes appear on your dashboard with a Join button that opens 15 minutes before the start." },
  { q: "Can I access recorded classes?", a: "Recorded lessons are available anytime during your access period, and instructors can share recordings of live sessions after they end." },
  { q: "Are courses suitable for beginners?", a: "Many are. Each course shows its level — Beginner, Intermediate or Advanced — and any prerequisites before you enrol." },
  { q: "Will I receive a certificate?", a: "Yes. When you complete every required lesson you can claim a certificate with a unique ID that anyone can verify on our website." },
  { q: "Can I interact with instructors?", a: "Yes. Ask questions in each lesson's discussion, during live classes, and get feedback on your assignments." },
  { q: "Are assignments and projects included?", a: "Courses include assignments, quizzes and practical projects that your instructors review and grade." },
  { q: "Can I access courses on mobile?", a: "Yes. The platform works in any modern mobile browser, and you can install it on your phone like an app." },
  { q: "How do I contact student support?", a: "Raise a ticket from Help & Support in your dashboard, use the contact form, or call +91 63628 50853." },
];

function SectionHeading({ eyebrow, title, description, align = "left", id, dark = false }: { eyebrow?: string; title: React.ReactNode; description?: string; align?: "left" | "center"; id?: string; dark?: boolean }) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow ? <p className={cn("eyebrow", dark && "text-[#7cc4ff]")}>{eyebrow}</p> : null}
      <h2 id={id} className={cn("mt-2 text-[1.625rem] leading-tight font-bold sm:text-[2rem]", dark ? "text-white" : "text-brand-navy-deep")}>{title}</h2>
      {description ? <p className={cn("mt-2.5 text-[0.9375rem] leading-relaxed", dark ? "text-white/75" : "text-muted-foreground")}>{description}</p> : null}
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      {/* 1. Hero */}
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#dcecff] via-[#eef6ff] to-white">
        <Container className="grid items-center gap-x-8 lg:grid-cols-[1.1fr_1fr]">
          <div className="animate-in-up relative z-10 py-12 sm:py-16 lg:py-20">
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-brand-blue-deep shadow-card">
              Learn Today. Build Your Future.
            </p>
            <h1 className="mt-6 text-[2.375rem] leading-[1.1] font-bold tracking-tight text-brand-navy-deep sm:text-[3.25rem]">
              Learn Industry-Ready Skills. Build a <span className="text-brand-blue">Future-Ready Career.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#41507a] sm:text-[1.0625rem]">
              Master in-demand technologies through expert-led training, practical projects, live classes and career-focused learning programmes.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/courses" className={cn(buttonVariants({ size: "lg" }), "shine h-12 rounded-full px-7")}>
                Explore Courses <ArrowRight aria-hidden="true" />
              </Link>
              <Link href="/live-classes" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-12 rounded-full px-7")}>
                <Video aria-hidden="true" /> Join Live Classes
              </Link>
            </div>
            <Suspense fallback={<div className="mt-10 h-16" />}>
              <HeroStats />
            </Suspense>
          </div>
          <div className="relative min-h-[24rem] self-stretch sm:min-h-[30rem]">
            <HeroShapes className="-right-[12%] left-[-4%]" />
            <Image
              src="/brand/home/hero-students.webp"
              alt="Two smiling students holding a laptop and notebooks"
              width={900}
              height={1050}
              priority
              sizes="(min-width: 1024px) 560px, 90vw"
              className="absolute inset-x-0 bottom-0 mx-auto h-[96%] w-full object-contain object-bottom"
            />
            <FloatChip className="top-[14%] right-0 hidden sm:flex" icon={Radio} tone="bg-rose-50 text-rose-600" title="Live learning" sub="Ask questions in real time" pulse />
            <FloatChip className="bottom-[10%] left-0 hidden sm:flex" icon={BadgeCheck} tone="bg-success/10 text-success" title="Verified certificates" sub="On every completed course" />
          </div>
        </Container>
      </section>

      {/* 2. Partners & ecosystem */}
      <Suspense fallback={null}>
        <Partners />
      </Suspense>

      {/* 4. Featured courses */}
      <section aria-labelledby="featured-title" className="py-14 sm:py-20">
        <Container>
          <SectionTitle id="featured-title" title="Explore Our" accent="Popular Programs" description="Choose from our latest industry-focused programmes." link={{ href: "/courses", label: "View all courses" }} />
          <Suspense
            fallback={
              <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }, (_, i) => <CourseCardSkeleton key={i} />)}
              </div>
            }
          >
            <Featured />
          </Suspense>
        </Container>
      </section>

      {/* 4. Learning experience */}
      <section aria-labelledby="why-title" className="bg-white py-14 sm:py-20">
        <Container>
          <SectionTitle id="why-title" title="A Complete" accent="Learning Experience" description="Everything you need to go from first lesson to finished project." align="center" />
          <ul className="stagger mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {BENEFITS.map((b) => <FeatureTile key={b.title} {...b} />)}
          </ul>
        </Container>
      </section>

      {/* 3. Categories */}
      <section id="categories" aria-labelledby="categories-title" className="scroll-mt-20 py-14 sm:py-20">
        <Container>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading id="categories-title" eyebrow="Categories" title={<>Explore Our <span className="text-brand-blue">Learning Categories</span></>} description="Discover the right skills and technologies to shape your future." />
            <Link href="/courses" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:text-brand-navy">
              Browse all courses <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <Suspense fallback={<TileSkeleton count={8} />}>
            <Categories />
          </Suspense>
        </Container>
      </section>

      {/* 5. Self-paced vs live */}
      <section aria-labelledby="modes-title" className="py-14 sm:py-20">
        <Container>
          <SectionHeading id="modes-title" eyebrow="Two ways to learn" title={<>Learn at Your Pace, or <span className="text-brand-blue">Live With Your Trainer</span></>} description="Every course is online. Choose recorded lessons, live sessions, or a hybrid of both." align="center" />
          <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_1fr_1.1fr]">
            <ModeCard icon={MonitorPlay} tone="bg-accent text-brand-blue" title="Self-paced online learning" items={SELF_PACED} image="/brand/home/study-flatlay.webp" />
            <ModeCard icon={Video} tone="bg-rose-50 text-rose-600" title="Instructor-led live classes" items={LIVE} image="/brand/home/live-class.webp" />
            <Suspense fallback={<div className="surface h-full min-h-80 animate-pulse" />}>
              <LivePreview />
            </Suspense>
          </div>
        </Container>
      </section>

      {/* 6. Learning paths */}
      <section aria-labelledby="paths-title" className="border-y bg-white py-14 sm:py-20">
        <Container>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading id="paths-title" eyebrow="Learning paths" title={<>Choose Your <span className="text-brand-blue">Career Path</span></>} description="Structured beginner-to-advanced routes with the skills, courses and projects for each role." />
            <Link href="/learning-paths" className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:text-brand-navy">
              All learning paths <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <Suspense fallback={<TileSkeleton count={4} />}>
            <Paths />
          </Suspense>
        </Container>
      </section>

      {/* 8. How learning works */}
      <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-20 bg-gradient-to-br from-brand-navy to-brand-navy-deep py-16 text-white sm:py-24">
        <Container>
          <SectionHeading id="how-title" eyebrow="How learning works" title="From first lesson to certificate in four steps" align="center" dark />
          <ol className="stagger relative mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div aria-hidden="true" className="absolute top-7 right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-transparent via-brand-cyan/50 to-transparent lg:block" />
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative text-center">
                <span className="relative mx-auto grid size-14 place-items-center rounded-2xl bg-brand-gradient text-white shadow-[0_0_0_8px_rgba(0,140,255,0.15)]">
                  <s.icon className="size-6" aria-hidden="true" />
                </span>
                <p className="mt-5 text-xs font-semibold tracking-[0.12em] text-[#7cc4ff]">0{i + 1}</p>
                <h3 className="mt-1 text-lg font-semibold">{s.title}</h3>
                <p className="mx-auto mt-2 max-w-60 text-sm leading-relaxed text-white/65">{s.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* 9. Instructors */}
      <Suspense fallback={null}>
        <InstructorsSection description="Real trainers. Practical insight. Personal guidance." className="bg-white" />
      </Suspense>

      {/* 10. Testimonials */}
      <Suspense fallback={null}>
        <StoriesSection />
      </Suspense>

      {/* 11. Career support */}
      <section aria-labelledby="career-title" className="py-14 sm:py-20">
        <Container>
          <div className="surface grid overflow-hidden lg:grid-cols-[1fr_1.1fr]">
            <div className="relative min-h-64 bg-brand-light">
              <Image src="/brand/home/certificate.webp" alt="Tekzow Academy graduate holding a certificate" fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
            </div>
            <div className="p-6 sm:p-10">
              <SectionHeading id="career-title" eyebrow="Career & placement support" title={<>Turn Your Skills Into <span className="text-brand-blue">Career Opportunities</span></>} description="Guidance that helps you present your skills with confidence. We support your preparation; we don't promise guaranteed placements." />
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {CAREER.map((c) => (
                  <li key={c.title} className="flex items-center gap-3 text-sm font-medium text-foreground">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-brand-blue"><c.icon className="size-4" aria-hidden="true" /></span>
                    {c.title}
                  </li>
                ))}
              </ul>
              <Link href="/career-support" className={cn(buttonVariants({ size: "lg" }), "mt-8")}>
                Explore career support <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* 12. FAQ */}
      <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 border-t bg-white py-14 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <SectionHeading id="faq-title" eyebrow="FAQ" title={<>Frequently Asked <span className="text-brand-blue">Questions</span></>} description="Can't find what you're looking for? Our team is happy to help." />
            <Link href="/contact" className={cn(buttonVariants({ variant: "outline" }), "mt-6")}>Contact support</Link>
          </div>
          <Accordion className="surface px-5">
            {FAQ.map((f, i) => (
              <AccordionItem key={f.q} value={`faq-${i}`}>
                <AccordionTrigger className="py-4 text-[0.9375rem]">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Container>
      </section>

      {/* 13. Final CTA */}
      <CtaBanner
        className="pt-14"
        title="Ready to Build Your Career in Tech?"
        description="Start learning with Tekzow Academy and build the skills that today's industries demand."
        primary={{ href: "/courses", label: "Enroll now" }}
        secondary={{ href: "/register", label: "Create free account" }}
      />
    </>
  );
}

function FloatChip({ className, icon: Icon, tone, title, sub, pulse = false }: { className?: string; icon: LucideIcon; tone: string; title: string; sub: string; pulse?: boolean }) {
  return (
    <div className={cn("surface animate-float absolute flex items-center gap-3 px-4 py-3 shadow-elevated", className)}>
      <span className={cn("relative grid size-10 place-items-center rounded-xl", tone)}>
        <Icon className="size-5" aria-hidden="true" />
        {pulse ? <span className="absolute -top-0.5 -right-0.5 size-2.5 animate-ping rounded-full bg-rose-500" aria-hidden="true" /> : null}
      </span>
      <div>
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{sub}</p>
      </div>
    </div>
  );
}

async function HeroStats() {
  const [{ homeStats }, counts] = await Promise.all([getSiteSettings(), getPlatformCounts()]);
  const auto: Record<string, number> = { "auto:courses": counts.courses, "auto:instructors": counts.instructors, "auto:learners": counts.learners, "auto:hours": counts.learning_hours };
  const stats = homeStats
    .map((s) => ({ label: s.label, value: s.value in auto ? (auto[s.value] > 0 ? `${auto[s.value].toLocaleString("en-IN")}` : "") : s.value }))
    .filter((s) => s.value)
    .slice(0, 4);
  if (!stats.length) return null;
  return (
    <dl className="mt-10 grid max-w-xl grid-cols-2 gap-5 sm:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="flex flex-col-reverse justify-end border-l-2 border-brand-blue/25 pl-3">
          <dt className="text-xs text-[#41507a]">{s.label}</dt>
          <dd className="text-xl font-bold text-brand-navy-deep tabular-nums sm:text-2xl">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

async function Partners() {
  const { showPartners } = await getSiteSettings();
  if (!showPartners) return null;
  return (
    <section aria-labelledby="partners-title" className="border-b bg-white py-12">
      <Container>
        <h2 id="partners-title" className="text-center text-sm font-medium text-muted-foreground">
          Our skill-development bodies and technology partners
        </h2>
        <div className="relative mt-8 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <ul className="marquee flex w-max items-center gap-12">
            {[...PARTNERS, ...PARTNERS].map((p, i) => (
              <li key={`${p.src}-${i}`} aria-hidden={i >= PARTNERS.length ? true : undefined} className="flex shrink-0 justify-center">
                <Image src={p.src} alt={i >= PARTNERS.length ? "" : p.name} width={300} height={300} className="h-14 w-auto object-contain opacity-80 grayscale transition hover:opacity-100 hover:grayscale-0" />
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}

async function Categories() {
  const [categories, counts] = await Promise.all([getActiveCategories(), getCategoryCourseCounts()]);
  if (!categories.length) return null;
  return (
    <ul className="stagger mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {categories.map((c) => {
        const meta = CATEGORY_META[c.slug];
        const Icon = meta?.icon ?? BookOpenCheck;
        const n = counts[c.slug] ?? 0;
        return (
          <li key={c.id}>
            <Link href={`/courses?category=${c.slug}`} className="group surface hover-lift flex h-full flex-col p-5">
              <span className={cn("grid size-12 place-items-center rounded-xl transition-transform group-hover:scale-110", meta?.tone ?? "bg-accent text-brand-blue")}>
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-semibold text-foreground">{c.name}</h3>
              <p className="mt-1.5 line-clamp-2 text-[0.8125rem] leading-relaxed text-muted-foreground">{c.description || meta?.blurb || "Explore courses in this category."}</p>
              <div className="mt-auto flex items-center justify-between pt-4 text-sm">
                <span className="text-muted-foreground">{n === 0 ? "Coming soon" : `${n} ${n === 1 ? "course" : "courses"}`}</span>
                <span className="inline-flex items-center gap-1 font-medium text-brand-blue">
                  Explore <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

async function Featured() {
  const courses = await getFeaturedCourses(12);
  if (!courses.length) {
    return <p className="mt-10 rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">New courses are being published. Check back soon.</p>;
  }
  return <FeaturedCourses courses={courses} />;
}

function ModeCard({ icon: Icon, tone, title, items, image }: { icon: LucideIcon; tone: string; title: string; items: string[]; image: string }) {
  return (
    <div className="surface hover-lift flex flex-col overflow-hidden">
      <div className="relative aspect-[16/9]">
        <Image src={image} alt="" fill sizes="(min-width: 1024px) 30vw, 100vw" className="object-cover" />
      </div>
      <div className="p-6">
        <span className={cn("grid size-11 place-items-center rounded-xl", tone)}><Icon className="size-5" aria-hidden="true" /></span>
        <h3 className="mt-4 text-lg font-semibold text-foreground">{title}</h3>
        <ul className="mt-4 grid gap-2.5">
          {items.map((i) => (
            <li key={i} className="flex items-center gap-2.5 text-sm text-muted-foreground">
              <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden="true" />
              {i}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

async function LivePreview() {
  const classes = await getPublicUpcomingClasses(3);
  return <LiveClassPreview classes={classes} />;
}

async function Paths() {
  const paths = (await getLearningPaths()).slice(0, 8);
  if (!paths.length) return null;
  return (
    <ul className="stagger mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {paths.map((p) => (
        <li key={p.id}>
          <Link href={`/learning-paths/${p.slug}`} className="group surface hover-lift flex h-full flex-col p-4">
            <span className="relative block aspect-[16/9] overflow-hidden rounded-xl"><Image src={pathArt(p.title)} alt="" fill sizes="(min-width: 1024px) 280px, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-105" /></span>
            <h3 className="mt-4 font-semibold text-foreground">{p.title}</h3>
            <p className="mt-1.5 line-clamp-2 text-[0.8125rem] leading-relaxed text-muted-foreground">{p.summary}</p>
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {p.skills.slice(0, 4).map((s) => (
                <li key={s} className="rounded-full bg-muted px-2 py-0.5 text-[0.6875rem] font-medium text-muted-foreground">{s}</li>
              ))}
              {p.skills.length > 4 ? <li className="rounded-full bg-muted px-2 py-0.5 text-[0.6875rem] font-medium text-muted-foreground">+{p.skills.length - 4}</li> : null}
            </ul>
            <div className="mt-auto flex items-center justify-between pt-5 text-sm">
              <span className="text-muted-foreground">{p.duration_label ?? "Beginner → Advanced"}</span>
              <ArrowRight className="size-4 text-brand-blue transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function TileSkeleton({ count }: { count: number }) {
  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <div key={i} className="h-44 animate-pulse rounded-xl bg-muted" />)}
    </div>
  );
}

