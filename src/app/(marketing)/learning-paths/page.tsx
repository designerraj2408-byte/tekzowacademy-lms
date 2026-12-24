import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Award, BookOpen, Briefcase, CheckCircle2, FolderKanban, Hammer, Layers, Rocket, Sprout, TrendingUp } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CourseThumbnail } from "@/features/courses/components/course-card";
import { PageHero } from "@/features/marketing/components/page-hero";
import { StoriesSection } from "@/features/marketing/components/people-sections";
import { ArrowDot, Container, CtaBanner, FeatureStrip, SectionTitle } from "@/features/marketing/components/section-parts";
import { pathArt } from "@/features/marketing/format";
import { getFeaturedCourses, getLearningPaths } from "@/features/marketing/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Learning paths",
  description: "Structured career paths from beginner to advanced: skills, recommended courses, projects and roles.",
  alternates: { canonical: "/learning-paths" },
};

const STRIP = [
  { icon: Layers, title: "Structured Learning", body: "Step-by-step path from beginner to advanced" },
  { icon: Hammer, title: "Real-world Projects", body: "Build the projects your role needs" },
  { icon: Briefcase, title: "Career Focused", body: "Skills aligned to real job roles" },
  { icon: Award, title: "Certificates", body: "A verifiable certificate for every course" },
];

const STAGES = [
  { icon: Sprout, title: "Beginner", body: "Build a strong foundation with core concepts", tone: "bg-success/10 text-success" },
  { icon: TrendingUp, title: "Intermediate", body: "Learn advanced tools and practical application", tone: "bg-accent text-brand-blue" },
  { icon: BookOpen, title: "Advanced", body: "Work on complex projects and use cases", tone: "bg-violet-50 text-violet-600" },
  { icon: Rocket, title: "Career Ready", body: "Portfolio, resume and interview preparation", tone: "bg-amber-50 text-amber-600" },
];

export default function LearningPathsPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Learning paths" }]}
        eyebrow="Learning Paths"
        title="Structured Learning Paths for"
        accent="Future-Ready Careers"
        description="Follow industry-aligned learning paths designed to take you from beginner to job-ready professional."
        cutout={{ src: "/brand/home/hero-students.webp", width: 900, height: 1050 }}
        aside={
          <ol className="grid gap-3.5 rounded-2xl bg-white p-5 shadow-elevated">
            {STAGES.map((s) => <li key={s.title} className="flex items-center gap-2.5 text-sm font-semibold text-brand-navy-deep"><CheckCircle2 className="size-5 fill-brand-blue text-white" aria-hidden="true" />{s.title}</li>)}
          </ol>
        }
      >
        <Link href="#paths" className={cn(buttonVariants({ size: "lg" }), "shine h-12 rounded-full px-7")}>Explore learning paths <ArrowRight aria-hidden="true" /></Link>
        <Link href="/career-support" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-12 rounded-full px-7")}>Career support</Link>
      </PageHero>
      <Container className="relative z-10 -mt-6"><FeatureStrip items={STRIP} /></Container>

      <section id="paths" aria-labelledby="paths-title" className="scroll-mt-24 py-14 sm:py-20">
        <Container>
          <SectionTitle id="paths-title" align="center" eyebrow="Explore paths" title="Choose Your" accent="Learning Path" description="Choose a path, build the right skills, and move towards your career goals." />
          <Suspense fallback={<div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted" />)}</div>}>
            <Paths />
          </Suspense>
        </Container>
      </section>

      <section aria-labelledby="stages-title" className="bg-white py-14 sm:py-20">
        <Container>
          <SectionTitle id="stages-title" eyebrow="Learning progression" title="Your Journey, Your" accent="Progress" description="Every path moves through the same four stages." />
          <ol className="stagger mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STAGES.map((s, i) => {
              const last = i === STAGES.length - 1;
              return (
                <li key={s.title} className={cn("surface relative p-5", last && "bg-brand-gradient border-transparent text-white")}>
                  <span className={cn("grid size-12 place-items-center rounded-full", last ? "bg-white/20" : s.tone)}><s.icon className="size-6" strokeWidth={1.75} aria-hidden="true" /></span>
                  <p className={cn("mt-4 font-bold", !last && "text-brand-navy-deep")}>{s.title}</p>
                  <p className={cn("mt-1 text-sm", last ? "text-white" : "text-muted-foreground")}>{s.body}</p>
                  {last ? null : <span aria-hidden="true" className="absolute top-1/2 -right-[1.4rem] z-10 hidden size-6 -translate-y-1/2 place-items-center rounded-full bg-white text-brand-blue shadow-card lg:grid"><ArrowRight className="size-3.5" /></span>}
                </li>
              );
            })}
          </ol>
        </Container>
      </section>

      <Suspense fallback={null}><SkillsAndCourses /></Suspense>
      <Suspense fallback={null}><StoriesSection title="Learner" accent="Stories" className="bg-white" /></Suspense>
      <CtaBanner className="pt-14" title="Ready to Start Your Learning Journey?" description="Not sure which path fits you? Our team will help you choose." primary={{ href: "/courses", label: "Explore courses" }} secondary={{ href: "/contact?subject=Choosing%20a%20learning%20path", label: "Ask an advisor" }} />
    </>
  );
}

async function Paths() {
  const paths = await getLearningPaths();
  if (!paths.length) return <p className="mt-8 rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">Learning paths are being prepared.</p>;
  return (
    <ul className="stagger mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {paths.map((p) => (
        <li key={p.id}>
          <Link href={`/learning-paths/${p.slug}`} className="group surface hover-lift flex h-full flex-col p-3">
            <span className="relative block aspect-[16/10] overflow-hidden rounded-xl">
              <Image src={pathArt(p.title)} alt="" fill sizes="(min-width: 1024px) 290px, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
            </span>
            <span className="flex flex-1 flex-col px-2 pt-4 pb-2">
              <span className="font-bold text-brand-navy-deep">{p.title}</span>
              <span className="mt-1 line-clamp-3 text-[0.8125rem] leading-relaxed text-muted-foreground">{p.summary}</span>
              <span className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs text-muted-foreground">
                <span className="flex flex-wrap gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1"><CheckCircle2 className="size-3.5 text-brand-blue" aria-hidden="true" />{p.skills.length} skills</span>
                  <span className="inline-flex items-center gap-1"><FolderKanban className="size-3.5 text-brand-blue" aria-hidden="true" />{p.projects.length} projects</span>
                </span>
                <ArrowDot />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function SkillsAndCourses() {
  const [paths, courses] = await Promise.all([getLearningPaths(), getFeaturedCourses(3)]);
  const skills = [...new Set(paths.flatMap((p) => p.skills))].slice(0, 12);
  if (!skills.length && !courses.length) return null;
  return (
    <section aria-label="Skills and courses" className="py-14 sm:py-20">
      <Container className="grid gap-6 lg:grid-cols-2">
        {skills.length ? (
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#dcebff] to-[#eef6ff] p-6 sm:p-8 sm:pr-52">
            <h2 className="text-2xl font-bold text-brand-navy-deep">Skills You&apos;ll <span className="text-brand-blue">Gain</span></h2>
            <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {skills.map((s) => <li key={s} className="flex items-start gap-2 text-sm font-medium text-brand-navy-deep"><CheckCircle2 className="mt-0.5 size-4 shrink-0 fill-brand-blue text-white" aria-hidden="true" />{s}</li>)}
            </ul>
            <Image src="/brand/art/student-books.webp" alt="" width={960} height={1200} sizes="210px" className="absolute right-0 bottom-0 hidden w-52 sm:block" />
          </div>
        ) : null}
        {courses.length ? (
          <div className="rounded-3xl bg-gradient-to-br from-[#eef6ff] to-[#dcebff] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold text-brand-navy-deep">Recommended <span className="text-brand-blue">Courses</span></h2>
              <Link href="/courses" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-blue-deep hover:text-brand-navy">View all courses <ArrowRight className="size-4" aria-hidden="true" /></Link>
            </div>
            <ul className="mt-5 grid gap-4 sm:grid-cols-3">
              {courses.map((c) => (
                <li key={c.id}>
                  <Link href={`/courses/${c.slug}` as never} className="group surface hover-lift flex h-full flex-col p-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                    <CourseThumbnail path={c.thumbnail_path} title={c.title} category={c.category_name} sizes="(min-width: 640px) 200px, 100vw" className="rounded-lg" />
                    <span className="flex flex-1 flex-col px-1.5 pt-3 pb-1.5">
                      <span className="line-clamp-2 text-sm font-bold text-brand-navy-deep">{c.title}</span>
                      <span className="mt-auto flex items-center justify-between gap-2 pt-3 text-xs text-muted-foreground"><span className="line-clamp-1">{c.category_name}</span><ArrowDot className="size-7" /></span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Container>
    </section>
  );
}
