import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Briefcase, CheckCircle2, Route } from "lucide-react";
import { PageHero } from "@/features/marketing/components/page-hero";
import { getLearningPaths } from "@/features/marketing/queries";

export const metadata: Metadata = {
  title: "Learning paths",
  description: "Structured career paths from beginner to advanced: skills, recommended courses, projects and roles.",
  alternates: { canonical: "/learning-paths" },
};

export default function LearningPathsPage() {
  return (
    <>
      <PageHero eyebrow="Learning paths" title="Choose Your Career Path" description="Each path groups the skills, courses and portfolio projects for one role, ordered from beginner to advanced." image="/brand/home/study-flatlay.webp" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <Suspense fallback={<div className="grid gap-5 md:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-72 animate-pulse rounded-xl bg-muted" />)}</div>}>
          <Paths />
        </Suspense>
      </div>
    </>
  );
}

async function Paths() {
  const paths = await getLearningPaths();
  if (!paths.length) return <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">Learning paths are being prepared.</p>;
  return (
    <ul className="stagger grid gap-5 md:grid-cols-2">
      {paths.map((p) => (
        <li key={p.id}>
          <Link href={`/learning-paths/${p.slug}`} className="group surface hover-lift flex h-full flex-col p-6">
            <div className="flex items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-navy text-brand-cyan"><Route className="size-6" aria-hidden="true" /></span>
              <div>
                <h2 className="text-lg font-semibold text-foreground">{p.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{p.summary}</p>
              </div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Skills covered</p>
                <ul className="mt-2 grid gap-1.5">
                  {p.skills.slice(0, 5).map((s) => (
                    <li key={s} className="flex items-center gap-2 text-sm text-foreground"><CheckCircle2 className="size-3.5 text-success" aria-hidden="true" />{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Career roles</p>
                <ul className="mt-2 grid gap-1.5">
                  {p.careers.map((c) => (
                    <li key={c} className="flex items-center gap-2 text-sm text-foreground"><Briefcase className="size-3.5 text-brand-blue" aria-hidden="true" />{c}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-auto flex items-center justify-between border-t pt-4 text-sm">
              <span className="text-muted-foreground">{p.duration_label ?? "Beginner → Intermediate → Advanced"}</span>
              <span className="inline-flex items-center gap-1 font-medium text-brand-blue">View path <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
