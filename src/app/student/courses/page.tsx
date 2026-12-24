import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookOpen, CheckCircle2, Clock, Compass, Loader } from "lucide-react";
import { BannerPoints, FilterPills, PageBanner, StatCard } from "@/components/layout/dashboard-parts";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, PageLoading } from "@/components/states/states";
import { MyCourseCard } from "@/features/learning/components/my-course-card";
import { getMyCourses } from "@/features/learning/queries";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My Courses" };

export default function MyCoursesPage({ searchParams }: PageProps<"/student/courses">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <MyCourses searchParams={searchParams} />
    </Suspense>
  );
}

async function MyCourses({ searchParams }: { searchParams: PageProps<"/student/courses">["searchParams"] }) {
  const access = await requirePortal("student", "/student/courses");
  if (!access.ok) return null;
  const { show } = await searchParams;
  const supabase = await createClient();
  const [courses, { data: rows }] = await Promise.all([
    getMyCourses(access.user.id),
    supabase.from("lesson_progress").select("watched_seconds").eq("student_id", access.user.id),
  ]);
  const done = courses.filter((c) => c.progress.total > 0 && c.progress.percent >= 100);
  const active = courses.filter((c) => !done.includes(c));
  const hours = (rows ?? []).reduce((s, r) => s + (r.watched_seconds ?? 0), 0) / 3600;
  const tab = show === "active" || show === "completed" ? show : "all";
  const shown = tab === "active" ? active : tab === "completed" ? done : courses;

  return (
    <>
      <PageBanner
        crumb="My Courses"
        title="My"
        accent="Courses"
        description="Track your learning, continue where you left off, and build industry-ready skills."
        art="/brand/art/student-laptop.webp"
        aside={<BannerPoints items={["Learn at your own pace", "Work on real projects", "Earn certificates", "Move your career forward"]} />}
        actions={<Link href="/courses" className={buttonVariants({ size: "lg" })}><Compass aria-hidden="true" /> Browse more courses</Link>}
        stats={
          <>
            <StatCard label="Total courses" value={courses.length} icon={BookOpen} tone="blue" />
            <StatCard label="In progress" value={active.length} icon={Loader} tone="cyan" />
            <StatCard label="Completed" value={done.length} icon={CheckCircle2} tone="green" />
            <StatCard label="Learning hours" value={hours < 0.1 ? 0 : hours.toFixed(1)} icon={Clock} tone="purple" />
          </>
        }
      />
      {courses.length === 0 ? (
        <EmptyState
          art="courses"
          icon={BookOpen}
          title="You haven't enrolled in a course yet"
          description="Browse the catalogue to find your first course."
          action={<Link href="/courses" className={buttonVariants()}>Browse courses</Link>}
        />
      ) : (
        <>
          <FilterPills
            label="Filter courses"
            items={[
              { label: "All Courses", href: "/student/courses", active: tab === "all", count: courses.length },
              { label: "In Progress", href: "/student/courses?show=active", active: tab === "active", count: active.length },
              { label: "Completed", href: "/student/courses?show=completed", active: tab === "completed", count: done.length },
            ]}
          />
          {shown.length ? (
            <div className="stagger mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((c) => <MyCourseCard key={c.enrollmentId} course={c} />)}
            </div>
          ) : (
            <EmptyState className="mt-6" icon={BookOpen} title={tab === "completed" ? "No completed courses yet" : "Nothing in progress"} description={tab === "completed" ? "Finish every required lesson and the course moves here." : "You've completed all your courses."} />
          )}
        </>
      )}
    </>
  );
}
