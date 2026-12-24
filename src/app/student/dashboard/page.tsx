import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Bell, CalendarClock, CheckCircle2, ClipboardList, Clock, Compass, GraduationCap, PlayCircle, Video } from "lucide-react";
import { Donut } from "@/components/charts/donut";
import { BarChart } from "@/components/charts/bar-chart";
import { BannerShapes, Panel, PanelLink, StatCard } from "@/components/layout/dashboard-parts";
import { istDay, learningStreak } from "@/features/learning/streak";
import { LocalTime } from "@/components/states/local-time";
import { EmptyState, PageLoading } from "@/components/states/states";
import { buttonVariants } from "@/components/ui/button";
import { listMyAssignments } from "@/features/assessments/queries";
import { CourseCard } from "@/features/courses/components/course-card";
import { getLatestCourses } from "@/features/courses/queries";
import { FeaturedCourse, MyCourseRow } from "@/features/learning/components/my-course-card";
import { getMyCourses } from "@/features/learning/queries";
import { listStudentLiveClasses } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { requestNow } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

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
    supabase.from("lesson_progress").select("watched_seconds, completed_at, updated_at").eq("student_id", me.id),
    supabase.from("notifications").select("id, title, body, action_url, created_at").order("created_at", { ascending: false }).limit(5),
  ]);

  const upcoming = classes.filter((c) => c.status === "scheduled" && new Date(c.ends_at).getTime() >= now).slice(0, 3);
  const pendingAll = assignments.filter((a) => !a.submission && (!a.dueAt || new Date(a.dueAt).getTime() >= now || a.allowLate));
  const pending = pendingAll.slice(0, 4);
  const completedCourses = courses.filter((c) => c.progress.total > 0 && c.progress.percent >= 100).length;
  const inProgress = courses.filter((c) => c.progress.percent < 100).slice(0, 4);
  const rows = progress.data ?? [];
  const hours = rows.reduce((s, r) => s + (r.watched_seconds ?? 0), 0) / 3600;
  const activeDays = new Set(rows.flatMap((r) => [istDay(new Date(r.updated_at)), ...(r.completed_at ? [istDay(new Date(r.completed_at))] : [])]));
  const streak = learningStreak(activeDays, now);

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

  const notStarted = courses.filter((c) => c.progress.completed === 0 && c.progress.percent < 100).length;
  const started = courses.length - completedCourses - notStarted;
  const pct = (n: number) => (courses.length ? Math.round((n / courses.length) * 100) : 0);
  const overall = courses.length ? Math.round(courses.reduce((s, c) => s + c.progress.percent, 0) / courses.length) : 0;
  const nextClass = upcoming[0];

  return (
    <div className="grid gap-6">
      <section className="relative isolate -mx-4 -mt-5 overflow-hidden bg-gradient-to-r from-[#eef6ff] via-[#e0efff] to-[#c9e2ff] sm:-mx-6 lg:-mx-8 lg:-mt-6">
        <BannerShapes />
        <Image src="/brand/art/student-laptop.webp" alt="" width={1200} height={800} priority sizes="480px" className="absolute right-[24%] bottom-0 -z-[5] hidden h-[94%] w-auto xl:block" />
        <div className="grid items-center gap-6 px-4 py-8 sm:px-6 md:grid-cols-[1fr_16rem] lg:px-8 xl:grid-cols-[1fr_17rem]">
          <div className="max-w-lg xl:max-w-[24rem] 2xl:max-w-lg">
            <p className="text-sm font-medium text-brand-blue-deep">{greeting(now)}</p>
            <h1 className="mt-1 text-[1.75rem] leading-tight font-bold text-brand-navy-deep sm:text-[2.25rem]">Welcome Back, <span className="text-brand-blue">{firstName}</span> <span aria-hidden="true">👋</span></h1>
            <p className="mt-2 text-sm leading-relaxed text-[#41507a] sm:text-[0.9375rem]">
              {next
                ? <>Continue your learning journey in <span className="font-semibold text-brand-navy-deep">{next.title}</span> and reach your goals.</>
                : courses.length
                  ? "You've finished all your courses. Ready for your next challenge?"
                  : "Start your learning journey with Tekzow Academy. Pick your first course to begin."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {next ? (
                <Link href={`/student/learn/${next.courseId}`} className={cn(buttonVariants({ size: "lg" }), "shine")}>Continue learning <ArrowRight aria-hidden="true" /></Link>
              ) : null}
              <Link href="/courses" className={cn(buttonVariants({ variant: next ? "outline" : "default", size: "lg" }))}><Compass aria-hidden="true" /> Explore courses</Link>
            </div>
          </div>
          <div className="surface relative p-5 shadow-elevated">
            <h2 className="font-bold text-brand-navy-deep">Your Progress</h2>
            <p className="mt-1 text-3xl font-bold text-brand-blue">{overall}%</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="bg-brand-gradient animate-grow h-full rounded-full" style={{ width: `${overall}%` }} /></div>
            <dl className="mt-4 grid gap-2.5 text-sm">
              {[
                { label: "Courses completed", value: `${completedCourses} / ${courses.length}` },
                { label: "Lessons completed", value: courses.reduce((s, c) => s + c.progress.completed, 0) },
                { label: "Certificates earned", value: certs.count ?? 0 },
              ].map((r) => (
                <div key={r.label} className="flex items-center justify-between gap-2"><dt className="flex items-center gap-2 text-muted-foreground"><CheckCircle2 className="size-4 text-brand-blue" aria-hidden="true" />{r.label}</dt><dd className="font-bold text-brand-navy-deep tabular-nums">{r.value}</dd></div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
          <Panel title="Continue Learning" action={courses.length ? <PanelLink href="/student/courses">View all</PanelLink> : undefined} className="xl:col-span-2">
            {next ? (
              <FeaturedCourse course={next} />
            ) : (
              <EmptyState
                art="courses"
                className="border-0 bg-transparent py-6"
                icon={PlayCircle}
                title={courses.length ? "All caught up" : "No courses yet"}
                description={courses.length ? "Great work. Find your next course in the catalogue." : "Courses you enrol in appear here so you can pick up where you left off."}
                action={<Link href="/courses" className={buttonVariants({ variant: "brand" })}>Browse courses</Link>}
              />
            )}
          </Panel>
          <Panel title="Upcoming Live Class" action={<PanelLink href="/student/live-classes">View all</PanelLink>} className="relative overflow-hidden">
            <div className="pointer-events-none absolute -right-12 -bottom-12 size-40 rounded-full bg-brand-cyan/10" aria-hidden="true" />
            {nextClass ? (
              <div className="relative">
                <div className="flex gap-4">
                  <DateTile iso={nextClass.starts_at} large />
                  <div className="min-w-0">
                    <p className="font-semibold text-brand-navy">{nextClass.title}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><Clock className="size-4" aria-hidden="true" /><LocalTime iso={nextClass.starts_at} /></p>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">{nextClass.instructorName ?? nextClass.courses.title}</p>
                  </div>
                </div>
                {new Date(nextClass.starts_at).getTime() - 15 * 60_000 <= now ? (
                  <a href={`/student/live-classes/${nextClass.id}/join`} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: "lg" }), "shine mt-5 w-full")}>
                    <Video aria-hidden="true" /> Join live class
                  </a>
                ) : (
                  <Link href="/student/live-classes" className={cn(buttonVariants({ size: "lg" }), "mt-5 w-full")}>
                    <Video aria-hidden="true" /> Join opens 15 min before
                  </Link>
                )}
                {upcoming.length > 1 ? <p className="mt-3 text-center text-xs text-muted-foreground">+{upcoming.length - 1} more scheduled</p> : null}
              </div>
            ) : (
              <p className="relative flex items-center gap-3 py-2 text-sm text-muted-foreground"><CalendarClock className="size-5 opacity-60" aria-hidden="true" />No classes scheduled yet.</p>
            )}
          </Panel>
      </div>

      {/* Stats */}
      <section aria-label="Learning summary" className="stagger grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard tone="blue" label="Learning hours" value={hours < 0.1 ? 0 : hours.toFixed(1)} icon={Clock} note={streak.current ? `${streak.current}-day learning streak` : "Learn today to start a streak"} href="/student/progress" />
        <StatCard tone="cyan" label="Courses enrolled" value={courses.length} icon={GraduationCap} href="/student/courses" />
        <StatCard tone="green" label="Assignments pending" value={pendingAll.length} icon={ClipboardList} href="/student/assignments" />
        <StatCard tone="purple" label="Live classes attended" value={classes.filter((c) => c.attended).length} icon={Video} href="/student/live-classes" />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
          <Panel title="My Courses" action={courses.length ? <PanelLink href="/student/courses">View all</PanelLink> : undefined} bodyClassName="px-3 pt-2 pb-3">
            {courses.length ? (
              <div className="grid divide-y">{courses.slice(0, 3).map((c) => <MyCourseRow key={c.enrollmentId} course={c} />)}</div>
            ) : (
              <p className="flex items-center gap-3 px-2 py-4 text-sm text-muted-foreground"><GraduationCap className="size-5 opacity-60" aria-hidden="true" />Courses you enrol in appear here.</p>
            )}
          </Panel>
          <Panel title="Pending Assignments" action={<PanelLink href="/student/assignments">All</PanelLink>} bodyClassName="p-0">
            {pending.length === 0 ? (
              <p className="flex items-center gap-3 px-5 py-6 text-sm text-muted-foreground"><ClipboardList className="size-5 opacity-60" aria-hidden="true" />Nothing due. Nice!</p>
            ) : (
              <ul className="divide-y">
                {pending.map((a) => {
                  const overdue = a.dueAt && new Date(a.dueAt).getTime() < now;
                  return (
                    <li key={a.id}>
                      <Link href={`/student/assignments/${a.id}`} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/50">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-brand-blue"><ClipboardList className="size-5" aria-hidden="true" /></span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">{a.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {a.courseTitle}
                          </p>
                        </div>
                        {a.dueAt ? <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", overdue ? "bg-destructive/10 text-destructive" : "bg-amber-50 text-amber-700")}>{overdue ? "Overdue" : "Due"} {new Date(a.dueAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
          <Panel title="Recent Activity" action={<PanelLink href="/student/notifications">All</PanelLink>} bodyClassName="p-0">
            {(notifications.data ?? []).length === 0 ? (
              <p className="flex items-center gap-3 px-5 py-6 text-sm text-muted-foreground"><Bell className="size-5 opacity-60" aria-hidden="true" />No activity yet.</p>
            ) : (
              <ol className="relative px-5 py-4">
                {(notifications.data ?? []).map((n, i, arr) => (
                  <li key={n.id} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < arr.length - 1 ? <span className="absolute top-4 bottom-0 left-[5px] w-px bg-border" aria-hidden="true" /> : null}
                    <span className="relative mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-brand-cyan bg-card" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm text-foreground">{n.title}</p>
                      <p className="text-xs text-muted-foreground">{new Date(n.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        {recommended.length ? (
          <section aria-labelledby="recommended" className="xl:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="recommended" className="text-lg font-bold text-brand-navy-deep">Recommended For You</h2>
              <PanelLink href="/courses">Explore courses</PanelLink>
            </div>
            <div className="stagger grid gap-5 sm:grid-cols-2">
              {recommended.slice(0, 2).map((c) => <CourseCard key={c.id} course={c} />)}
            </div>
          </section>
        ) : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
          <Panel className="xl:col-span-2" title="Learning Activity" description={`${lessonsThisFortnight} ${lessonsThisFortnight === 1 ? "lesson" : "lessons"} completed in the last 14 days`}>
            <BarChart bare title="Lessons completed per day" data={chart} color="#00A6FF" />
          </Panel>
        <div className="grid content-start gap-6">
          <Panel title="Learning Progress">
            {courses.length ? (
              <div className="flex items-center gap-5">
                <Donut
                  label={`Overall progress ${overall}%`}
                  centerValue={`${overall}%`}
                  centerLabel="Overall progress"
                  segments={[
                    { value: pct(completedCourses), color: "#12805c" },
                    { value: pct(started), color: "#00A6FF" },
                  ]}
                />
                <ul className="grid flex-1 gap-3 text-sm">
                  {[
                    { label: "Completed", value: pct(completedCourses), color: "bg-success" },
                    { label: "In progress", value: pct(started), color: "bg-brand-cyan" },
                    { label: "Not started", value: pct(notStarted), color: "bg-[#cbd5e1]" },
                  ].map((r) => (
                    <li key={r.label} className="flex items-center gap-2">
                      <span className={cn("size-2.5 rounded-full", r.color)} aria-hidden="true" />
                      <span className="flex-1 text-muted-foreground">{r.label}</span>
                      <span className="font-semibold text-foreground tabular-nums">{r.value}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Your progress appears here once you enrol in a course.</p>
            )}
          </Panel>
          <section className="animate-in-up relative overflow-hidden rounded-2xl border border-[#d3e6fd] bg-gradient-to-br from-[#dcecff] to-[#f3faff] p-5">
            <div className="relative flex items-center gap-4">
              <Image src="/brand/illustrations/trophy.webp" alt="" width={88} height={88} className="animate-float size-20 shrink-0 drop-shadow-[0_8px_16px_rgba(17,30,70,0.18)]" />
              <div>
                <p className="font-semibold text-brand-navy">{(certs.count ?? 0) > 0 ? "You're doing great!" : completedCourses ? "Almost there!" : "Keep going!"}</p>
                <p className="mt-0.5 text-sm text-[#41507a]">
                  {(certs.count ?? 0) > 0 ? "Keep learning to unlock your next certificate." : "Finish a course to earn a certificate employers can verify."}
                </p>
                <Link href="/student/certificates" className={cn(buttonVariants({ size: "sm" }), "mt-3")}>View certificates <ArrowRight aria-hidden="true" /></Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function DateTile({ iso, large = false }: { iso: string; large?: boolean }) {
  const d = new Date(iso);
  return (
    <span className={cn("grid shrink-0 place-content-center rounded-xl bg-accent text-center", large ? "size-16" : "size-12")} aria-hidden="true">
      <span className="text-xs font-semibold text-brand-blue-deep">{d.toLocaleDateString("en-IN", { month: "short", timeZone: "Asia/Kolkata" })}</span>
      <span className={cn("leading-none font-bold text-brand-navy", large ? "text-2xl" : "text-lg")}>{d.toLocaleDateString("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" })}</span>
    </span>
  );
}
