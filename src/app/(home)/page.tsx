import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Award, BriefcaseBusiness, ChartNoAxesColumnIncreasing, CirclePlay, Clock, GraduationCap, Laptop, Layers, MonitorPlay, UserStar, UsersRound, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { categoryArt, RatingBadge } from "@/features/courses/components/course-card";
import { FORMAT_LABEL } from "@/features/courses/constants";
import type { CatalogCourse } from "@/features/courses/queries";
import { HomeHeading } from "@/features/marketing/components/home-heading";
import { Container, CtaBanner } from "@/features/marketing/components/section-parts";
import { StoryCarousel } from "@/features/marketing/components/story-carousel";
import { initialsOf } from "@/features/marketing/format";
import { getFeaturedCourses, getPlatformCounts, getPublicInstructors, getTestimonials } from "@/features/marketing/queries";
import { PARTNERS } from "@/features/marketing/site-content";
import { getSiteSettings } from "@/features/settings/queries";
import { publicStorageUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: "Tekzow Academy | Learn Skills. Build Your Future." },
  description:
    "Learn industry-ready skills through expert-led training, live classes, recorded lessons and practical projects in development, design, cyber security, marketing, AI and more.",
  alternates: { canonical: "/" },
};

const BENEFITS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Laptop, title: "Live & Recorded Classes", body: "Learn at your convenience." },
  { icon: Layers, title: "Hands-on Projects", body: "Build a real portfolio." },
  { icon: UserStar, title: "Industry Mentors", body: "Learn from experts." },
  { icon: BriefcaseBusiness, title: "Career Support", body: "Resume and interview guidance." },
  { icon: Award, title: "Verified Certificates", body: "Showcase your skills with credibility." },
];

export default function HomePage() {
  return (
    <>
      <Hero />
      <Suspense fallback={<div className="h-20 border-b" />}>
        <Partners />
      </Suspense>

      <section aria-labelledby="featured-title" className="pt-10 pb-8">
        <Container>
          <div className="flex items-end justify-between gap-4">
            <HomeHeading id="featured-title" eyebrow="Featured courses" title={<>Explore Our <br />Popular Programs</>} />
            <ViewAll href="/courses">View All Courses</ViewAll>
          </div>
          <Suspense fallback={<CardsSkeleton />}>
            <Programs />
          </Suspense>
        </Container>
      </section>

      <section aria-labelledby="why-title" className="py-8">
        <Container className="grid items-center gap-7 lg:grid-cols-[19rem_1fr] xl:grid-cols-[21rem_1fr]">
          <HomeHeading id="why-title" eyebrow="Why Tekzow Academy" title={<>A Complete <br />Learning Experience</>} description="More than just courses — get the skills, experience and support to build a successful career." />
          <ul className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {BENEFITS.map((b) => (
              <li key={b.title} className="flex flex-col items-center rounded-2xl bg-[#eef5ff] px-3 py-6 text-center transition-colors last:max-sm:col-span-2 hover:bg-[#e2eeff]">
                <b.icon className="size-9 text-brand-blue" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="mt-3 text-[0.9375rem] leading-tight font-bold text-brand-navy-deep">{b.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#41507a]">{b.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <Suspense fallback={null}>
        <Instructors />
      </Suspense>
      <Suspense fallback={null}>
        <Stories />
      </Suspense>

      <CtaBanner
        className="pt-10 pb-8"
        art={{ src: "/brand/art/laptop-cap.webp", width: 900, height: 600 }}
        title="Ready to Build Your Career"
        accent="in Tech?"
        description="Join Tekzow Academy and take the next step towards your dream job."
        primary={{ href: "/courses", label: "Enroll Now" }}
      />
    </>
  );
}

function ViewAll({ href, children }: { href: "/courses" | "/instructors"; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex shrink-0 items-center gap-1.5 rounded text-sm font-medium text-brand-blue-deep hover:text-brand-navy">
      {children} <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  );
}

function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-[#eaf4ff]">
      {/* Campus photo, faded out behind the text */}
      <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-20 w-full lg:w-[62%]">
        <Image src="/brand/home/campus.webp" alt="" fill priority sizes="(min-width: 1024px) 62vw, 100vw" className="object-cover object-right opacity-90" />
      </div>
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-[linear-gradient(180deg,#f3f9ff_45%,rgba(243,249,255,0.35)_75%)] lg:bg-[linear-gradient(90deg,#f5faff_38%,rgba(238,246,255,0.75)_58%,rgba(234,244,255,0)_85%)]" />
      <Container className="relative grid lg:min-h-[31rem] lg:grid-cols-[1.02fr_1fr] xl:min-h-[33rem]">
        <div className="animate-in-up relative z-10 pt-9 lg:pb-8 xl:pt-11">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand-blue/35 bg-white/80 px-3.5 py-1.5 text-[0.8125rem] font-semibold text-brand-navy-deep">
            <GraduationCap className="size-4.5 fill-brand-blue/20 text-brand-blue" aria-hidden="true" /> Professional Tech Training
          </p>
          <h1 id="hero-title" className="mt-4 text-[2rem] leading-[1.12] font-bold tracking-[-0.03em] text-brand-navy-deep sm:text-[2.75rem] lg:text-[2.5rem] xl:text-[3.125rem]">
            Learn Industry-Ready <br className="max-sm:hidden" />Skills. Build a <br className="max-sm:hidden" />
            <span className="text-brand-blue">Future-Ready Career.</span>
          </h1>
          <p className="mt-4 max-w-[28rem] text-[0.9375rem] leading-relaxed text-[#2b3a63] sm:text-base">
            Master in-demand technologies through expert-led training, practical projects, live classes and career support.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/courses" className={cn(buttonVariants({ size: "lg" }), "shine h-11 rounded-full px-6")}>
              Explore Courses <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/live-classes" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 rounded-full border-brand-blue bg-white px-5 text-brand-navy-deep")}>
              <CirclePlay className="text-brand-blue" aria-hidden="true" /> Join Live Classes
            </Link>
          </div>
          <Suspense fallback={<div className="mt-8 h-12" />}>
            <HeroStats />
          </Suspense>
        </div>
        <div className="relative mt-6 h-[17rem] sm:h-[24rem] lg:mt-0 lg:h-auto">
          <svg aria-hidden="true" viewBox="0 0 600 440" preserveAspectRatio="xMidYMax slice" className="absolute inset-y-0 left-1/2 -z-10 h-full w-[min(32rem,100%)] -translate-x-1/2 overflow-visible lg:-left-10 lg:w-[calc(100%+4rem)] lg:translate-x-0">
            <defs>
              <linearGradient id="hero-a" x1="0.7" y1="0" x2="0.2" y2="1"><stop stopColor="#1f8fff" /><stop offset="1" stopColor="#a9d6ff" /></linearGradient>
              <linearGradient id="hero-b" x1="0.8" y1="0" x2="0.2" y2="1"><stop stopColor="#a5d3ff" /><stop offset="1" stopColor="#e3f1ff" stopOpacity="0.4" /></linearGradient>
            </defs>
            <g strokeWidth="70" strokeLinejoin="round">
              <path d="M10 420 L112 100 L126 112 L96 300 Z" fill="url(#hero-b)" stroke="url(#hero-b)" />
              <path d="M70 430 L200 190 L470 70 L380 430 Z" fill="url(#hero-a)" stroke="url(#hero-a)" />
              <path d="M430 430 L560 190 L566 196 L510 430 Z" fill="url(#hero-a)" stroke="url(#hero-a)" />
            </g>
          </svg>
          {/* On desktop the lower-left corner fades out so the statistics stay readable */}
          <Image
            src="/brand/home/hero-duo.webp"
            alt="Two smiling students with backpacks, a laptop and a notebook"
            width={1200}
            height={800}
            priority
            sizes="(min-width: 1280px) 720px, (min-width: 1024px) 56vw, 95vw"
            className="absolute bottom-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 object-contain object-bottom lg:left-[55%] lg:h-[96%] lg:[mask-image:linear-gradient(90deg,transparent_16%,#000_32%),linear-gradient(0deg,transparent_24%,#000_38%)]"
          />
        </div>
      </Container>
    </section>
  );
}

const statIcon = (label: string): LucideIcon =>
  /learner|student/i.test(label) ? UsersRound : /instructor|mentor|trainer/i.test(label) ? GraduationCap : /complete|hour|placement|rate/i.test(label) ? ChartNoAxesColumnIncreasing : /course/i.test(label) ? Layers : Award;

async function HeroStats() {
  const [{ homeStats }, counts] = await Promise.all([getSiteSettings(), getPlatformCounts()]);
  const auto: Record<string, number> = { "auto:courses": counts.courses, "auto:instructors": counts.instructors, "auto:learners": counts.learners, "auto:hours": counts.learning_hours };
  const stats = homeStats
    .map((s) => ({ label: s.label, value: s.value in auto ? (auto[s.value] > 0 ? auto[s.value].toLocaleString("en-IN") : "") : s.value }))
    .filter((s) => s.value)
    .slice(0, 4);
  if (!stats.length) return null;
  return (
    <dl className="mt-8 grid grid-cols-2 gap-x-4 gap-y-5 sm:flex sm:gap-x-0">
      {stats.map((s) => {
        const Icon = statIcon(s.label);
        return (
          <div key={s.label} className="flex items-center gap-2 sm:border-l sm:border-brand-blue/40 sm:px-3 sm:first:border-l-0 sm:first:pl-0 xl:px-4">
            <Icon className="size-7 shrink-0 text-brand-blue" strokeWidth={2} aria-hidden="true" />
            <div className="flex flex-col-reverse">
              <dt className="text-xs leading-tight text-[#2b3a63]">{s.label}</dt>
              <dd className="text-lg leading-tight font-bold text-brand-navy-deep tabular-nums">{s.value}</dd>
            </div>
          </div>
        );
      })}
    </dl>
  );
}

async function Partners() {
  const { showPartners } = await getSiteSettings();
  if (!showPartners) return null;
  return (
    <section aria-labelledby="partners-title">
      <Container>
        <div className="flex flex-col items-center gap-3 border-b py-4 md:flex-row md:gap-10">
          <h2 id="partners-title" className="shrink-0 text-sm font-medium text-brand-navy-deep">Our Training &amp; Technology Partners</h2>
          <div className="w-full min-w-0 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
            <ul className="marquee flex w-max items-center gap-14">
              {[...PARTNERS, ...PARTNERS].map((p, i) => (
                <li key={`${p.src}-${i}`} aria-hidden={i >= PARTNERS.length ? true : undefined} className="shrink-0">
                  <Image src={p.src} alt={i >= PARTNERS.length ? "" : p.name} width={300} height={300} className="h-12 w-auto object-contain mix-blend-multiply" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}

async function Programs() {
  const courses = await getFeaturedCourses(4);
  if (!courses.length) return <p className="mt-6 rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">New courses are being published. Check back soon.</p>;
  return (
    <ul className="stagger mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {courses.map((c) => <li key={c.id}><ProgramCard course={c} /></li>)}
    </ul>
  );
}

/** Photos for courses without an uploaded thumbnail; other categories use the shared artwork. */
const CATEGORY_PHOTO: Record<string, string> = {
  "Full Stack Development": "/brand/photos/full-stack.webp",
  "UI/UX Design": "/brand/photos/uiux.webp",
  "Digital Marketing": "/brand/photos/digital-marketing.webp",
  "Game Development": "/brand/photos/game-dev.webp",
};

function hours(minutes: number | null) {
  if (!minutes) return null;
  if (minutes < 60) return `${minutes} min`;
  const h = Math.round((minutes / 60) * 10) / 10;
  return `${h} ${h === 1 ? "Hour" : "Hours"}`;
}

function ProgramCard({ course: c }: { course: CatalogCourse }) {
  const time = hours(c.duration_minutes);
  return (
    <article className="group surface hover-lift relative flex h-full flex-col has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/40">
      <div className="relative">
        <div className="relative aspect-[2.15/1] overflow-hidden rounded-t-[inherit] bg-brand-light">
          <Image src={publicStorageUrl("course-thumbnails", c.thumbnail_path) ?? CATEGORY_PHOTO[c.category_name] ?? categoryArt(c.category_name)} alt="" fill sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        </div>
        <span className="absolute -bottom-3 left-3 max-w-[85%] truncate rounded-full bg-[#d8ecff] px-3 py-1 text-xs font-semibold text-brand-navy-deep">{c.category_name}</span>
      </div>
      <div className="flex flex-1 flex-col px-4 pt-6 pb-4">
        <h3 className="line-clamp-2 text-[1.0625rem] leading-snug font-bold text-brand-navy-deep">
          <Link href={`/courses/${c.slug}`} className="after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none">{c.title}</Link>
        </h3>
        {c.short_description ? <p className="mt-1.5 line-clamp-2 text-[0.8125rem] leading-relaxed text-[#41507a]">{c.short_description}</p> : null}
        <div className="mt-auto flex items-center gap-4 pt-4 text-[0.8125rem] font-medium text-brand-navy-deep">
          {time ? <span className="inline-flex items-center gap-1.5"><Clock className="size-4" aria-hidden="true" />{time}</span> : null}
          {c.rating_count ? <RatingBadge avg={c.rating_avg} count={c.rating_count} /> : <span className="inline-flex items-center gap-1.5"><MonitorPlay className="size-4" aria-hidden="true" />{FORMAT_LABEL[c.format]}</span>}
          <span className="ml-auto grid size-8 shrink-0 place-items-center rounded-full border-[1.5px] border-brand-blue text-brand-blue transition-colors group-hover:bg-brand-blue group-hover:text-white" aria-hidden="true"><ArrowRight className="size-4" /></span>
        </div>
      </div>
    </article>
  );
}

function CardsSkeleton() {
  return (
    <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted" />)}
    </div>
  );
}

async function Instructors() {
  const list = (await getPublicInstructors()).slice(0, 3);
  if (!list.length) return null;
  return (
    <section aria-labelledby="instructors-title" className="py-8">
      <Container className="grid items-center gap-7 lg:grid-cols-[19rem_1fr] xl:grid-cols-[21rem_1fr]">
        <HomeHeading id="instructors-title" eyebrow="Our instructors" title={<>Learn From <br />Industry Experts</>} description="Get guidance from experienced professionals who work in real-world tech environments." />
        <div>
          <div className="mb-3 flex justify-end"><ViewAll href="/instructors">View All Instructors</ViewAll></div>
          <ul className={cn("stagger grid gap-5", list.length > 1 && "sm:grid-cols-2", list.length > 2 && "xl:grid-cols-3")}>
            {list.map((i) => {
              const photo = publicStorageUrl("avatars", i.avatar_path);
              return (
                <li key={i.id}>
                  <Link href={`/instructors/${i.id}`} className="group surface hover-lift flex h-full min-h-32 overflow-hidden">
                    {photo ? (
                      <Image src={photo} alt="" width={240} height={260} className="w-28 shrink-0 object-cover object-top" />
                    ) : (
                      <span className="grid w-28 shrink-0 place-items-center bg-gradient-to-b from-[#e3f0ff] to-[#bfdcff] text-2xl font-bold text-brand-blue-deep" aria-hidden="true">{initialsOf(i.full_name)}</span>
                    )}
                    <span className="flex min-w-0 flex-1 flex-col justify-center p-4">
                      <span className="truncate font-bold text-brand-navy-deep">{i.full_name}</span>
                      <span className="line-clamp-2 text-[0.8125rem] text-[#41507a]">{i.headline || "Instructor"}</span>
                      {i.years_experience ? <span className="mt-2 text-[0.8125rem] text-[#2b3a63]">{i.years_experience}+ years experience</span> : null}
                      <span className="mt-2 text-[0.8125rem] font-medium text-brand-navy-deep">{i.course_count} {i.course_count === 1 ? "course" : "courses"}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </Container>
    </section>
  );
}

async function Stories() {
  const items = (await getTestimonials()).slice(0, 9);
  if (!items.length) return null;
  return (
    <section aria-labelledby="stories-title" className="pt-8">
      <Container>
        <StoryCarousel items={items} />
      </Container>
    </section>
  );
}
