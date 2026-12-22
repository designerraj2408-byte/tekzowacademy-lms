import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookOpen, CalendarClock, CheckCircle2, ClipboardCheck, FolderKanban, Plus, TrendingUp, UserPlus, Users, Video } from "lucide-react";
import { HeroBanner, Panel, PanelLink, StatCard } from "@/components/layout/dashboard-parts";
import { LocalTime } from "@/components/states/local-time";
import { EmptyState, PageLoading } from "@/components/states/states";
import { buttonVariants } from "@/components/ui/button";
import { CourseThumbnail } from "@/features/courses/components/course-card";
import { CourseStatusBadge } from "@/features/teaching/components/course-status-badge";
import { getRoster, getTeacherStats, listTeacherLiveClasses, listTeachingCourses } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";
import { requestNow } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

export default function TeacherDashboardPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <TeacherDashboard />
    </Suspense>
  );
}

async function TeacherDashboard() {
  const access = await requirePortal("teacher", "/teacher/dashboard");
  if (!access.ok) return null;
  const me = access.user;
  const firstName = me.fullName.split(" ")[0] || "there";
  const now = requestNow();
  const [stats, courses, classes] = await Promise.all([getTeacherStats(), listTeachingCourses(me.id), listTeacherLiveClasses(me.id)]);

  // Per-course rosters (bounded) for enrolments and performance.
  const tracked = courses.filter((c) => c.studentCount > 0).slice(0, 8);
  const rosters = await Promise.all(tracked.map(async (c) => ({ course: c, roster: await getRoster(c.id).catch(() => []) })));
  const recent = rosters
    .flatMap(({ course, roster }) => roster.map((r) => ({ ...r, courseTitle: course.title, courseId: course.id })))
    .sort((a, b) => b.enrolled_at.localeCompare(a.enrolled_at))
    .slice(0, 6);
  const completedLessons = rosters.reduce((n, { roster }) => n + roster.reduce((m, r) => m + r.completed_lessons, 0), 0);
  const performance = rosters
    .map(({ course, roster }) => ({
      course,
      avg: roster.length ? Math.round(roster.reduce((s, r) => s + r.progress_percent, 0) / roster.length) : 0,
      finished: roster.filter((r) => r.progress_percent >= 100).length,
      students: roster.length,
    }))
    .sort((a, b) => b.students - a.students);
  const upcoming = classes.filter((c) => c.status === "scheduled" && new Date(c.ends_at).getTime() >= now).slice(0, 4);

  return (
    <div className="grid gap-6">
      <HeroBanner
        eyebrow="Instructor workspace"
        title={<>Welcome back, {firstName}!</>}
        description={
          stats?.to_grade
            ? <>You have <span className="font-semibold text-brand-navy">{stats.to_grade} {stats.to_grade === 1 ? "submission" : "submissions"}</span> waiting for grading.</>
            : "Build courses, run live classes and follow how your students are doing."
        }
        photo="/brand/dashboard/hero-instructor.webp"
        actions={
          <>
            <Link href="/teacher/courses/new" className={cn(buttonVariants({ variant: "brand", size: "lg" }), "shine")}><Plus aria-hidden="true" /> Create course</Link>
            <Link href="/teacher/live-classes/new" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "border-brand-navy/30 bg-white/70")}><Video aria-hidden="true" /> Schedule class</Link>
          </>
        }
      />

      <section aria-label="Teaching summary" className="stagger grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard tone="blue" label="Total students" value={stats?.student_count ?? null} icon={Users} href="/teacher/students" />
        <StatCard tone="cyan" label="Active courses" value={courses.filter((c) => c.status === "published").length} icon={BookOpen} note={`${courses.length} total`} href="/teacher/courses" />
        <StatCard tone="green" label="Lessons completed" value={completedLessons} icon={CheckCircle2} note={stats?.avg_completion != null ? `Avg. completion ${stats.avg_completion}%` : undefined} />
        <StatCard tone="amber" label="To grade" value={stats?.to_grade ?? null} icon={ClipboardCheck} href="/teacher/submissions" note="Submitted assignments" />
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="grid content-start gap-6 xl:col-span-2">
          <Panel title="My courses" action={<PanelLink href="/teacher/courses">All courses</PanelLink>} bodyClassName="p-0">
            {courses.length === 0 ? (
              <EmptyState
                art="courses"
                className="m-5"
                icon={FolderKanban}
                title="No courses yet"
                description="Create your first course to start building modules and lessons."
                action={<Link href="/teacher/courses/new" className={buttonVariants()}><Plus aria-hidden="true" />Create course</Link>}
              />
            ) : (
              <ul className="divide-y">
                {courses.slice(0, 5).map((c) => (
                  <li key={c.id}>
                    <Link href={`/teacher/courses/${c.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-muted/50">
                      <div className="hidden w-24 shrink-0 overflow-hidden rounded-lg sm:block">
                        <CourseThumbnail path={c.thumbnailPath} title={c.title} category={c.categoryName} sizes="96px" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{c.title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{c.lessonCount} lessons · {c.studentCount} students{c.categoryName ? ` · ${c.categoryName}` : ""}</p>
                      </div>
                      <CourseStatusBadge status={c.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Student performance" description="Average progress of active students in each course" bodyClassName="p-0">
            {performance.length === 0 ? (
              <p className="flex items-center gap-3 px-5 py-6 text-sm text-muted-foreground"><TrendingUp className="size-5 opacity-60" aria-hidden="true" />Performance appears once students enrol.</p>
            ) : (
              <ul className="divide-y">
                {performance.map((p) => (
                  <li key={p.course.id} className="grid gap-2 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_200px] sm:items-center sm:gap-6">
                    <div className="min-w-0">
                      <Link href={`/teacher/courses/${p.course.id}/students`} className="block truncate text-sm font-medium text-foreground hover:text-brand-blue-deep">{p.course.title}</Link>
                      <p className="text-xs text-muted-foreground">{p.students} students · {p.finished} finished</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={p.avg} aria-valuemin={0} aria-valuemax={100} aria-label={`${p.course.title} average progress`}>
                        <div className={cn("animate-grow h-full rounded-full", p.avg >= 70 ? "bg-success" : "bg-brand-blue-deep")} style={{ width: `${p.avg}%` }} />
                      </div>
                      <span className="w-10 text-right text-xs font-medium text-foreground tabular-nums">{p.avg}%</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="grid content-start gap-6">
          <Panel title="Upcoming classes" action={<PanelLink href="/teacher/live-classes">All</PanelLink>} bodyClassName="p-0">
            {upcoming.length === 0 ? (
              <div className="px-5 py-6 text-sm text-muted-foreground">
                <p className="flex items-center gap-3"><CalendarClock className="size-5 opacity-60" aria-hidden="true" />No classes scheduled.</p>
                <Link href="/teacher/live-classes/new" className="mt-3 inline-flex text-sm font-medium text-brand-blue-deep hover:text-brand-navy">Schedule a class</Link>
              </div>
            ) : (
              <ul className="divide-y">
                {upcoming.map((c) => (
                  <li key={c.id}>
                    <Link href={`/teacher/live-classes/${c.id}`} className="block px-5 py-3.5 transition-colors hover:bg-muted/50">
                      <p className="truncate text-sm font-medium text-foreground">{c.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{c.courses.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground"><LocalTime iso={c.starts_at} /></p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Recent enrolments" action={<PanelLink href="/teacher/students">Students</PanelLink>} bodyClassName="p-0">
            {recent.length === 0 ? (
              <p className="flex items-center gap-3 px-5 py-6 text-sm text-muted-foreground"><UserPlus className="size-5 opacity-60" aria-hidden="true" />No enrolments yet.</p>
            ) : (
              <ul className="divide-y">
                {recent.map((r) => (
                  <li key={`${r.courseId}-${r.student_id}`} className="flex items-center gap-3 px-5 py-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-[11px] font-semibold text-brand-navy" aria-hidden="true">
                      {(r.full_name || "S").split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{r.full_name || "Student"}</p>
                      <p className="truncate text-xs text-muted-foreground">{r.courseTitle}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{new Date(r.enrolled_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
