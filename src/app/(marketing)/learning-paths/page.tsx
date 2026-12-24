import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Award, BookOpen, Briefcase, CheckCircle2, FolderKanban, Hammer, Layers, Rocket, Sprout, TrendingUp } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CourseCard } from "@/features/courses/components/course-card";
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
      >
        <Link href="#paths" className={cn(buttonVariants({ size: "lg" }), "shine h-12 rounded-full px-7")}>Explore learning paths <ArrowRight aria-hidden="true" /></Link>
        <Link href="/career-support" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-12 rounded-full px-7")}>Career support</Link>
      </PageHero>
      <Container className="relative z-10 -mt-6"><FeatureStrip items={STRIP} /></Container>

      <section id="paths" aria-labelledby="paths-title" className="scroll-mt-24 py-14 sm:py-20">
        <Container>
          <SectionTitle id="paths-title" title="Explore" accent="Learning Paths" description="Choose a path, build the right skills, and move towards your career goals." />
          <Suspense fallback={<div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted" />)}</div>}>
            <Paths />
          </Suspense>
        </Container>
      </section>

      <section aria-labelledby="stages-title" className="bg-white py-14 sm:py-20">
        <Container>
          <SectionTitle id="stages-title" title="Your Journey, Your" accent="Progress" align="center" />
          <ol className="stagger relative mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div aria-hidden="true" className="absolute top-8 right-[12%] left-[12%] hidden border-t-2 border-dashed border-brand-blue/30 lg:block" />
            {STAGES.map((s) => (
              <li key={s.title} className="relative text-center">
                <span className={cn("mx-auto grid size-16 place-items-center rounded-full ring-8 ring-white", s.tone)}><s.icon className="size-7" strokeWidth={1.75} aria-hidden="true" /></span>
                <p className="mt-4 font-bold text-brand-navy-deep">{s.title}</p>
                <p className="mx-auto mt-1 max-w-52 text-sm text-muted-foreground">{s.body}</p>
              </li>
            ))}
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
  const skills = [...new Set(paths.flatMap((p) => p.skills))].slice(0, 18);
  if (!skills.length && !courses.length) return null;
  return (
    <section aria-label="Skills and courses" className="py-14 sm:py-20">
      <Container className="grid gap-12">
        {skills.length ? (
          <div>
            <SectionTitle title="Skills You'll" accent="Gain" />
            <ul className="mt-6 flex flex-wrap gap-2.5">
              {skills.map((s) => <li key={s} className="inline-flex items-center gap-2 rounded-full border bg-white px-4 py-2 text-sm font-medium text-brand-navy-deep"><CheckCircle2 className="size-4 text-brand-blue" aria-hidden="true" />{s}</li>)}
            </ul>
          </div>
        ) : null}
        {courses.length ? (
          <div>
            <SectionTitle title="Recommended" accent="Courses" link={{ href: "/courses", label: "View all courses" }} />
            <div className="stagger mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{courses.map((c) => <CourseCard key={c.id} course={c} />)}</div>
          </div>
        ) : null}
      </Container>
    </section>
  );
}
