import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookOpen, ClipboardCheck, FolderKanban, TrendingUp, Users } from "lucide-react";
import { PageHeader, StatCard } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { CourseStatusBadge } from "@/features/teaching/components/course-status-badge";
import { getTeacherStats, listTeachingCourses } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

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
  const firstName = access.user.fullName.split(" ")[0] || "there";
  const [stats, courses] = await Promise.all([getTeacherStats(), listTeachingCourses(access.user.id)]);

  return (
    <>
      <PageHeader title={`Welcome, ${firstName}`} description="Manage your courses and learners." />
      <section aria-label="Teaching summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="My courses" value={stats?.course_count ?? null} icon={BookOpen} />
        <StatCard label="Active students" value={stats?.student_count ?? null} icon={Users} />
        <StatCard
          label="Average completion"
          value={stats?.avg_completion === null || stats?.avg_completion === undefined ? null : `${stats.avg_completion}%`}
          icon={TrendingUp}
        />
        <Link href="/teacher/submissions" className="rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
          <StatCard label="Submissions to grade" value={stats?.to_grade ?? null} icon={ClipboardCheck} />
        </Link>
      </section>
      <section aria-labelledby="my-courses" className="mt-6">
        <h2 id="my-courses" className="mb-3 text-base font-semibold">
          My courses
        </h2>
        {courses.length === 0 ? (
          <EmptyState icon={FolderKanban} title="No courses yet" description="Create a course to start building lessons." />
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {courses.slice(0, 6).map((c) => (
              <li key={c.id}>
                <Link href={`/teacher/courses/${c.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 text-sm hover:bg-muted/50">
                  <span className="flex-1 font-medium">{c.title}</span>
                  <span className="text-muted-foreground">
                    {c.lessonCount} lessons · {c.studentCount} students
                  </span>
                  <CourseStatusBadge status={c.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href="/teacher/courses/new" className="mt-3 inline-block text-sm font-medium text-brand-blue-deep hover:underline">
          + New course
        </Link>
      </section>
    </>
  );
}
