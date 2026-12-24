import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Briefcase, Compass, FileCheck2, Hammer, MessagesSquare, Presentation, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHero } from "@/features/marketing/components/page-hero";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Career support",
  description: "Resume building, interview preparation, portfolio reviews, career counselling and internship guidance for Tekzow Academy learners.",
  alternates: { canonical: "/career-support" },
};

const SERVICES = [
  { icon: FileCheck2, title: "Resume building", body: "Turn your course projects and skills into a clear, role-focused resume." },
  { icon: MessagesSquare, title: "Interview preparation", body: "Practise common technical and HR questions and learn how to talk about your work." },
  { icon: Presentation, title: "Portfolio development", body: "Shape assignments and projects into a portfolio employers can review." },
  { icon: Compass, title: "Career counselling", body: "Talk through which path, course and level fits your goals." },
  { icon: Briefcase, title: "Internship guidance", body: "Advice on finding, applying for and making the most of internships." },
  { icon: Sparkles, title: "Job opportunity updates", body: "Openings we hear about are shared with learners through announcements." },
  { icon: Hammer, title: "Industry project experience", body: "Practical, real-world projects built into the courses." },
];

export default function CareerSupportPage() {
  return (
    <>
      <PageHero eyebrow="Career support" title="Turn Your Skills Into" accent="Career Opportunities" description="Guidance alongside your course so you can present your skills with confidence. We help you prepare; we don't promise guaranteed placements." cutout={{ src: "/brand/art/student-thumbs-up.webp", width: 960, height: 1200 }}>
        <Link href="/contact?subject=Career%20support" className={cn(buttonVariants({ size: "lg" }), "shine h-12 px-6")}>Talk to a career advisor <ArrowRight aria-hidden="true" /></Link>
        <Link href="/learning-paths" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-12 bg-white px-6")}>Explore learning paths</Link>
      </PageHero>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <ul className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <li key={s.title} className="surface hover-lift p-6">
              <span className="grid size-12 place-items-center rounded-xl bg-accent text-brand-blue"><s.icon className="size-6" aria-hidden="true" /></span>
              <h2 className="mt-4 font-semibold text-foreground">{s.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ul>
        <div className="mt-12 grid items-center gap-8 overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-brand-navy to-brand-navy-deep p-8 text-white sm:p-10 md:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="text-2xl font-bold">Not sure where to start?</h2>
            <p className="mt-2 text-white/70">Tell us your background and goals. We&apos;ll suggest a course and a path that fits.</p>
            <Link href="/contact?subject=Career%20counselling" className={cn(buttonVariants({ size: "lg" }), "mt-6 bg-brand-gradient text-white hover:brightness-110")}>Book career counselling</Link>
          </div>
          <Image src="/brand/cta.png" alt="" width={360} height={420} className="mx-auto hidden h-56 w-auto object-contain md:block" />
        </div>
      </div>
    </>
  );
}
