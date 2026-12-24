import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, CheckCircle2, FolderKanban, Route, Star, TrendingUp } from "lucide-react";
import { RoadSteps } from "@/components/layout/road-steps";
import { FilterPills, PageBanner, PromoBanner, StatCard } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { buttonVariants } from "@/components/ui/button";
import { pathArt } from "@/features/marketing/format";
import { getLearningPath, getLearningPaths } from "@/features/marketing/queries";
import { pathProgress } from "@/features/learning/path-progress";
import { getMyCourses } from "@/features/learning/queries";
import { requirePortal } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Learning paths" };

export default function StudentPathsPage({ searchParams }: PageProps<"/student/learning-paths">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Paths searchParams={searchParams} />
    </Suspense>
  );
}

async function Paths({ searchParams }: { searchParams: PageProps<"/student/learning-paths">["searchParams"] }) {
  const access = await requirePortal("student", "/student/learning-paths");
  if (!access.ok) return null;
  const { show } = await searchParams;
  const [list, mine] = await Promise.all([getLearningPaths(), getMyCourses(access.user.id)]);
  const details = await Promise.all(list.map((p) => getLearningPath(p.slug)));
  const percent = new Map(mine.map((c) => [c.courseId, c.progress.percent]));
  const paths = list.map((path, i) => {
    const courses = details[i]?.courses ?? [];
    return { path, courses: courses.length, ...pathProgress(courses.map((c) => c.id), percent) };
  });
  const active = paths.filter((p) => p.state === "active");
  const done = paths.filter((p) => p.state === "completed");
  const tab = show === "active" || show === "completed" ? show : "all";
  const shown = tab === "active" ? active : tab === "completed" ? done : paths;

  return (
    <>
      <PageBanner
        crumb="Learning Paths"
        title="Learning"
        accent="Paths"
        description="Follow a structured path from beginner to advanced and build skills for the role you want."
        art="/brand/art/student-thumbs-up.webp"
        aside={<RoadSteps />}
        stats={
          <>
            <StatCard label="Available paths" value={paths.length} icon={Route} tone="blue" />
            <StatCard label="In progress" value={active.length} icon={TrendingUp} tone="cyan" />
            <StatCard label="Completed" value={done.length} icon={CheckCircle2} tone="green" />
            <StatCard label="Skills to gain" value={new Set(list.flatMap((p) => p.skills)).size} icon={Star} tone="purple" />
          </>
        }
      />
      <FilterPills
        label="Filter learning paths"
        items={[
          { label: "All Paths", href: "/student/learning-paths", active: tab === "all", count: paths.length },
          { label: "In Progress", href: "/student/learning-paths?show=active", active: tab === "active", count: active.length },
          { label: "Completed", href: "/student/learning-paths?show=completed", active: tab === "completed", count: done.length },
        ]}
      />
      {shown.length ? (
        <ul className="stagger mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => (
            <li key={p.path.id} className="surface hover-lift flex flex-col p-3">
              <span className="relative block aspect-[16/9] overflow-hidden rounded-xl"><Image src={pathArt(p.path.title)} alt="" fill sizes="(min-width: 1280px) 360px, 50vw" className="object-cover" />
                {p.state !== "none" ? <span className={cn("absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-xs font-semibold", p.state === "completed" ? "bg-[#d9f5e8] text-[#0f7a55]" : "bg-[#dcecff] text-brand-blue-deep")}>{p.state === "completed" ? "Completed" : "In Progress"}</span> : null}
              </span>
              <div className="flex flex-1 flex-col px-2 pt-4 pb-2">
                <h2 className="font-bold text-brand-navy-deep">{p.path.title}</h2>
                <p className="mt-1 line-clamp-2 text-[0.8125rem] text-muted-foreground">{p.path.summary}</p>
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Route className="size-3.5 text-brand-blue" aria-hidden="true" />{p.courses ? `${p.courses} ${p.courses === 1 ? "course" : "courses"}` : "Courses coming soon"}</span>
                  <span className="inline-flex items-center gap-1"><FolderKanban className="size-3.5 text-brand-blue" aria-hidden="true" />{p.path.projects.length} projects</span>
                </p>
                <div className="mt-auto pt-4">
                  {p.state !== "none" ? (
                    <div className="mb-4 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={p.percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${p.path.title} progress`}>
                        <div className="bg-brand-gradient animate-grow h-full rounded-full" style={{ width: `${p.percent}%` }} />
                      </div>
                      <span className="text-xs font-semibold tabular-nums">{p.percent}%</span>
                    </div>
                  ) : null}
                  <Link href={`/learning-paths/${p.path.slug}`} className={cn(buttonVariants({ variant: p.state === "active" ? "default" : "outline" }), "w-full")}>
                    {p.state === "active" ? "Continue path" : "View path"} <ArrowRight aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState className="mt-6" icon={Route} title={tab === "all" ? "Learning paths are being prepared" : "Nothing here yet"} description={tab === "all" ? "Check back soon." : "A path starts when you enrol in one of its courses."} />
      )}
      <PromoBanner title="Not sure which path fits you?" text="Tell us your goal and our team will help you choose where to start." action={<Link href="/contact?type=meeting&subject=Choosing%20a%20learning%20path" className="bg-brand-gradient shine inline-flex h-11 items-center rounded-lg px-6 text-sm font-semibold text-white shadow-card">Book a meeting</Link>} />
    </>
  );
}
