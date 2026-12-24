import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Briefcase, CheckCircle2, Clock, FolderKanban, Route } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/dashboard-parts";
import { buttonVariants } from "@/components/ui/button";
import { CourseCard } from "@/features/courses/components/course-card";
import { LEVEL_LABEL } from "@/features/courses/constants";
import { pathArt } from "@/features/marketing/format";
import { getLearningPath, getLearningPaths } from "@/features/marketing/queries";
import { cn } from "@/lib/utils";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function generateStaticParams() {
  const paths = await getLearningPaths();
  return paths.length ? paths.map((p) => ({ slug: p.slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/learning-paths/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = SLUG_RE.test(slug) ? await getLearningPath(slug) : null;
  if (!data) return { title: "Learning path not found", robots: { index: false } };
  return { title: `${data.path.title} learning path`, description: data.path.summary, alternates: { canonical: `/learning-paths/${slug}` } };
}

export default function PathPage({ params }: PageProps<"/learning-paths/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-7xl animate-pulse px-4 py-16" />}>
      <PathContent params={params} />
    </Suspense>
  );
}

async function PathContent({ params }: { params: PageProps<"/learning-paths/[slug]">["params"] }) {
  const { slug } = await params;
  const data = SLUG_RE.test(slug) ? await getLearningPath(slug) : null;
  if (!data) notFound();
  const { path, courses } = data;
  const stages = (["beginner", "intermediate", "professional"] as const).map((lvl) => ({ lvl, items: courses.filter((c) => c.level === lvl) })).filter((s) => s.items.length);

  return (
    <>
      <section className="border-b relative isolate overflow-hidden bg-gradient-to-br from-brand-navy-deep to-[#0a2f8f] text-white">
        <Image src={pathArt(path.title)} alt="" fill priority sizes="100vw" className="-z-10 object-cover object-right opacity-40 [mask-image:linear-gradient(to_right,transparent_30%,black)]" />
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <Breadcrumbs items={[{ label: "Learning paths", href: "/learning-paths" }, { label: path.title }]} className="[&_a]:text-white/70 [&_a:hover]:text-white [&_li]:text-white/75 [&_span]:text-white" />
          <div className="mt-6 flex items-start gap-4">
            <span className="hidden size-14 shrink-0 place-items-center rounded-2xl bg-brand-gradient text-white sm:grid"><Route className="size-7" aria-hidden="true" /></span>
            <div className="max-w-3xl">
              <h1 className="text-[2rem] leading-tight font-bold sm:text-[2.5rem]">{path.title}</h1>
              <p className="mt-3 text-white/85 sm:text-lg">{path.summary}</p>
              <div className="mt-6 flex flex-wrap gap-3 text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1"><Clock className="size-4 text-brand-cyan" aria-hidden="true" />{path.duration_label ?? "Self-paced and live options"}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">Beginner → Advanced</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">{courses.length} {courses.length === 1 ? "course" : "courses"}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_20rem] lg:px-8">
        <div className="min-w-0">
          {path.description ? <p className="mb-10 leading-relaxed text-muted-foreground">{path.description}</p> : null}
          <h2 className="text-xl font-semibold text-foreground">Recommended courses</h2>
          {stages.length ? (
            <ol className="mt-6 grid gap-10">
              {stages.map((s, i) => (
                <li key={s.lvl}>
                  <p className="flex items-center gap-3 text-sm font-semibold text-brand-navy">
                    <span className="grid size-7 place-items-center rounded-full bg-brand-blue text-xs text-white">{i + 1}</span>
                    {LEVEL_LABEL[s.lvl]} stage
                  </p>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2">
                    {s.items.map((c) => <CourseCard key={c.id} course={c} />)}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed bg-white p-8 text-center">
              <p className="text-sm text-muted-foreground">Courses for this path are being published. Browse the catalogue or ask us which course to start with.</p>
              <div className="mt-4 flex justify-center gap-3">
                <Link href="/courses" className={buttonVariants({ variant: "outline" })}>Browse courses</Link>
                <Link href="/contact" className={buttonVariants()}>Ask an advisor</Link>
              </div>
            </div>
          )}
        </div>
        <aside className="grid content-start gap-5">
          <InfoList title="Skills covered" icon={CheckCircle2} tone="text-success" items={path.skills} />
          <InfoList title="Practical projects" icon={FolderKanban} tone="text-brand-blue" items={path.projects} />
          <InfoList title="Career opportunities" icon={Briefcase} tone="text-amber-600" items={path.careers} note="Roles this path prepares you for. Placement isn't guaranteed." />
          <Link href="/career-support" className={cn(buttonVariants({ variant: "outline" }), "w-full")}>Career support <ArrowRight aria-hidden="true" /></Link>
        </aside>
      </div>
    </>
  );
}

function InfoList({ title, icon: Icon, tone, items, note }: { title: string; icon: typeof CheckCircle2; tone: string; items: string[]; note?: string }) {
  if (!items.length) return null;
  return (
    <section className="surface p-5">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      <ul className="mt-3 grid gap-2">
        {items.map((s) => <li key={s} className="flex items-start gap-2 text-sm text-muted-foreground"><Icon className={cn("mt-0.5 size-4 shrink-0", tone)} aria-hidden="true" />{s}</li>)}
      </ul>
      {note ? <p className="mt-3 text-xs text-muted-foreground">{note}</p> : null}
    </section>
  );
}
