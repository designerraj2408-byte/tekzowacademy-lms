import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookOpenCheck, CheckCircle2, Clock, Flame, Trophy } from "lucide-react";
import { PageBanner, Panel, StatCard } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { getMyCourses } from "@/features/learning/queries";
import { istDay, learningStreak, minutesPerDay } from "@/features/learning/streak";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { requestNow } from "@/lib/time";

export const metadata: Metadata = { title: "Learning progress" };

export default function ProgressPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Progress />
    </Suspense>
  );
}

async function Progress() {
  const access = await requirePortal("student", "/student/progress");
  if (!access.ok) return null;
  const me = access.user;
  const now = requestNow();
  const supabase = await createClient();
  const [courses, { data: rows }] = await Promise.all([
    getMyCourses(me.id),
    supabase.from("lesson_progress").select("updated_at, completed_at, watched_seconds").eq("student_id", me.id),
  ]);
  const progress = rows ?? [];
  const active = new Set<string>();
  for (const r of progress) {
    active.add(istDay(new Date(r.updated_at)));
    if (r.completed_at) active.add(istDay(new Date(r.completed_at)));
  }
  const streak = learningStreak(active, now);
  const week = minutesPerDay(progress, now, 7);
  const weekTotal = week.reduce((s, d) => s + d.minutes, 0);
  const max = Math.max(30, ...week.map((d) => d.minutes));
  const lessonsDone = progress.filter((r) => r.completed_at).length;
  const hours = progress.reduce((s, r) => s + r.watched_seconds, 0) / 3600;

  return (
    <>
      <PageBanner crumb="Learning Progress" title="Learning" accent="Progress" art="/brand/art/student-thumbs-up.webp" description="Your streak, weekly study time and progress in each course." />
      <section className="stagger mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard tone="amber" label="Current streak" value={`${streak.current} ${streak.current === 1 ? "day" : "days"}`} icon={Flame} note={`Best: ${streak.best} ${streak.best === 1 ? "day" : "days"}`} />
        <StatCard tone="blue" label="This week" value={`${weekTotal} min`} icon={Clock} note="Video watch time, last 7 days" />
        <StatCard tone="green" label="Lessons completed" value={lessonsDone} icon={CheckCircle2} />
        <StatCard tone="purple" label="Total hours" value={hours < 0.1 ? 0 : `${hours.toFixed(1)}h`} icon={Trophy} />
      </section>
      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Panel title="Weekly study time" description="Minutes of video watched per day (IST)">
          <div className="flex h-48 items-end gap-3" role="img" aria-label={week.map((d) => `${d.label}: ${d.minutes} minutes`).join(", ")}>
            {week.map((d, i) => (
              <div key={d.key} className="flex h-full flex-1 flex-col items-center gap-2">
                <span className="text-[11px] text-muted-foreground tabular-nums">{d.minutes || ""}</span>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className={`animate-grow w-full origin-bottom rounded-t-lg ${i === week.length - 1 ? "bg-gradient-to-t from-brand-blue to-brand-cyan" : "bg-[#b9d9ff]"}`}
                    style={{ height: `${Math.max(4, (d.minutes / max) * 100)}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-muted-foreground">{d.label}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Course progress" description={`${courses.length} enrolled`}>
          {courses.length === 0 ? (
            <EmptyState art="courses" icon={BookOpenCheck} title="No courses yet" description="Enrol in a course to start tracking progress." />
          ) : (
            <ul className="grid gap-4">
              {courses.map((c) => (
                <li key={c.courseId}>
                  <Link href={`/student/learn/${c.courseId}`} className="group block">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate font-medium text-foreground group-hover:text-brand-blue">{c.title}</span>
                      <span className="shrink-0 text-muted-foreground tabular-nums">{c.progress.completed}/{c.progress.total} · {c.progress.percent}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                      <div className="animate-grow h-full origin-left rounded-full bg-gradient-to-r from-brand-blue to-brand-cyan" style={{ width: `${c.progress.percent}%` }} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
