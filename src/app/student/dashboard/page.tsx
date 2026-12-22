import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Award, Bell, BookOpen, CalendarClock, CheckCircle2, ClipboardList, Clock, Compass, PlayCircle, Video } from "lucide-react";
import { BarChart } from "@/components/charts/bar-chart";
import { Panel, PanelLink, StatCard } from "@/components/layout/dashboard-parts";
import { LocalTime } from "@/components/states/local-time";
import { EmptyState, PageLoading } from "@/components/states/states";
import { buttonVariants } from "@/components/ui/button";
import { listMyAssignments } from "@/features/assessments/queries";
import { CourseCard } from "@/features/courses/components/course-card";
import { getLatestCourses } from "@/features/courses/queries";
import { MyCourseRow } from "@/features/learning/components/my-course-card";
import { getMyCourses } from "@/features/learning/queries";
import { listStudentLiveClasses } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { requestNow } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <StudentDashboard />
    </Suspense>
  );
}

const DAY = 86_400_000;

function greeting(now: number) {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(new Date(now)));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

async function StudentDashboard() {
  const access = await requirePortal("student", "/student/dashboard");
  if (!access.ok) return null; // PortalGate renders the denial state.
  const me = access.user;
  const firstName = me.fullName.split(" ")[0] || "there";
  const now = requestNow();
  const supabase = await createClient();
  const since = new Date(now - 13 * DAY);
  since.setUTCHours(0, 0, 0, 0);

  const [courses, classes, assignments, certs, progress, notifications] = await Promise.all([
    getMyCourses(me.id),
    listStudentLiveClasses(),
    listMyAssignments(me.id),
    supabase.from("certificates").select("id", { count: "exact", head: true }).eq("student_id", me.id).is("revoked_at", null),
    supabase.from("lesson_progress").select("watched_seconds, completed_at").eq("student_id", me.id),
    supabase.from("notifications").select("id, title, body, action_url, created_at").order("created_at", { ascending: false }).limit(5),
  ]);

  const upcoming = classes.filter((c) => c.status === "scheduled" && new Date(c.ends_at).getTime() >= now).slice(0, 3);
  const pending = assignments
    .filter((a) => !a.submission && (!a.dueAt || new Date(a.dueAt).getTime() >= now || a.allowLate))
    .slice(0, 4);
  const completedCourses = courses.filter((c) => c.progress.total > 0 && c.progress.percent >= 100).length;
  const inProgress = courses.filter((c) => c.progress.percent < 100).slice(0, 4);
  const rows = progress.data ?? [];
  const hours = rows.reduce((s, r) => s + (r.watched_seconds ?? 0), 0) / 3600;

  // Lessons completed per day, last 14 days (IST).
  const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
  const counts = new Map<string, number>();
  for (const r of rows) if (r.completed_at) counts.set(dayKey(new Date(r.completed_at)), (counts.get(dayKey(new Date(r.completed_at))) ?? 0) + 1);
  const chart = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now - (13 - i) * DAY);
    return { label: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(d), value: counts.get(dayKey(d)) ?? 0 };
  });
  const lessonsThisFortnight = chart.reduce((s, d) => s + d.value, 0);

  const enrolledIds = new Set(courses.map((c) => c.courseId));
  const recommended = (await getLatestCourses(8)).filter((c) => !enrolledIds.has(c.id)).slice(0, 3);
  const next = inProgress[0];

  return (
    <div className="grid gap-6">
      {/* Welcome */}
      <section className="surface relative overflow-hidden p-6 sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-2/3 bg-[radial-gradient(circle_at_90%_10%,rgba(26,199,251,0.12),transparent_60%)]" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{greeting(now)},</p>
            <h1 className="mt-1 text-2xl font-semibold text-foreground sm:text-[1.75rem]">{firstName} 👋</h1>
            <p className="mt-2 max-w-lg text-sm text-muted-foreground">
              {next
                ? <>Pick up where you left off in <span className="font-medium text-foreground">{next.title}</span>.</>
                : courses.length
                  ? "You've completed all your courses. Ready for the next one?"
                  : "Welcome to Tekzow Academy. Find your first course to get started."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {next ? (
              <Link href={`/student/learn/${next.courseId}`} className={buttonVariants({ size: "lg" })}>
                <PlayCircle aria-hidden="true" /> Resume learning
              </Link>
            ) : (
              <Link href="/courses" className={buttonVariants({ size: "lg" })}>
                <Compass aria-hidden="true" /> Explore courses
              </Link>
            )}
            <Link href="/student/live-classes" className={buttonVariants({ size: "lg", variant: "outline" })}>
              <Video aria-hidden="true" /> Live classes
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section aria-label="Learning summary" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Enrolled courses" value={courses.length} icon={BookOpen} href="/student/courses" />
        <StatCard label="Courses completed" value={completedCourses} icon={CheckCircle2} note={courses.length ? `${courses.length - completedCourses} in progress` : undefined} />
        <StatCard label="Hours watched" value={hours < 0.1 ? 0 : hours.toFixed(1)} icon={Clock} note="Video learning time" />
        <StatCard label="Certificates" value={certs.count ?? 0} icon={Award} href="/student/certificates" />
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="grid content-start gap-6 xl:col-span-2">
          <Panel title="Continue learning" action={courses.length ? <PanelLink href="/student/courses">My learning</PanelLink> : undefined} bodyClassName="p-2 sm:p-3">
            {inProgress.length ? (
              <div className="grid gap-1">
                {inProgress.map((c) => <MyCourseRow key={c.enrollmentId} course={c} />)}
              </div>
            ) : (
              <EmptyState
                className="m-2 border-0 bg-transparent"
                icon={PlayCircle}
                title={courses.length ? "All caught up" : "No courses yet"}
                description={courses.length ? "Great work. Find your next course in the catalogue." : "Courses you enrol in appear here so you can pick up where you left off."}
                action={<Link href="/courses" className={buttonVariants({ variant: "outline" })}>Browse courses</Link>}
              />
            )}
          </Panel>

          <Panel title="Learning activity" description={`${lessonsThisFortnight} ${lessonsThisFortnight === 1 ? "lesson" : "lessons"} completed in the last 14 days`}>
            <BarChart bare title="Lessons completed per day" data={chart} />
          </Panel>
        </div>

        <div className="grid content-start gap-6">
          <Panel title="Upcoming live classes" action={<PanelLink href="/student/live-classes">All</PanelLink>} bodyClassName="p-0">
            {upcoming.length === 0 ? (
              <p className="flex items-center gap-3 px-5 py-6 text-sm text-muted-foreground"><CalendarClock className="size-5 opacity-60" aria-hidden="true" />No classes scheduled.</p>
            ) : (
              <ul className="divide-y">
                {upcoming.map((c) => {
                  const live = new Date(c.starts_at).getTime() - 15 * 60_000 <= now;
                  return (
                    <li key={c.id} className="flex items-start gap-3 px-5 py-4">
                      <DateTile iso={c.starts_at} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{c.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{c.courses.title}</p>
                        <p className="mt-1 text-xs text-muted-foreground"><LocalTime iso={c.starts_at} /></p>
                      </div>
                      {live && c.meeting_url ? (
                        <a href={c.meeting_url} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: "sm", variant: "brand" }))}>Join</a>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Pending assignments" action={<PanelLink href="/student/assignments">All</PanelLink>} bodyClassName="p-0">
            {pending.length === 0 ? (
              <p className="flex items-center gap-3 px-5 py-6 text-sm text-muted-foreground"><ClipboardList className="size-5 opacity-60" aria-hidden="true" />Nothing due. Nice!</p>
            ) : (
              <ul className="divide-y">
                {pending.map((a) => {
                  const overdue = a.dueAt && new Date(a.dueAt).getTime() < now;
                  return (
                    <li key={a.id}>
                      <Link href={`/student/assignments/${a.id}`} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/50">
                        <span className={cn("size-2 shrink-0 rounded-full", overdue ? "bg-destructive" : "bg-warning")} aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">{a.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {a.courseTitle}
                            {a.dueAt ? <> · {overdue ? "Overdue" : "Due"} {new Date(a.dueAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</> : null}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Recent activity" action={<PanelLink href="/student/notifications">All</PanelLink>} bodyClassName="p-0">
            {(notifications.data ?? []).length === 0 ? (
              <p className="flex items-center gap-3 px-5 py-6 text-sm text-muted-foreground"><Bell className="size-5 opacity-60" aria-hidden="true" />No activity yet.</p>
            ) : (
              <ol className="relative px-5 py-4">
                {(notifications.data ?? []).map((n, i, arr) => (
                  <li key={n.id} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < arr.length - 1 ? <span className="absolute top-4 bottom-0 left-[5px] w-px bg-border" aria-hidden="true" /> : null}
                    <span className="relative mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-brand-blue-deep bg-card" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm text-foreground">{n.title}</p>
                      <p className="text-xs text-muted-foreground">{new Date(n.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
      </div>

      {recommended.length ? (
        <section aria-labelledby="recommended">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="recommended" className="text-base font-semibold text-foreground">Recommended for you</h2>
            <PanelLink href="/courses">Explore courses</PanelLink>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {recommended.map((c) => <CourseCard key={c.id} course={c} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function DateTile({ iso }: { iso: string }) {
  const d = new Date(iso);
  return (
    <span className="grid w-11 shrink-0 overflow-hidden rounded-lg border text-center" aria-hidden="true">
      <span className="bg-brand-navy py-0.5 text-[10px] font-semibold text-white uppercase">{d.toLocaleDateString("en-IN", { month: "short", timeZone: "Asia/Kolkata" })}</span>
      <span className="py-1 text-base leading-none font-semibold text-foreground">{d.toLocaleDateString("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" })}</span>
    </span>
  );
}
