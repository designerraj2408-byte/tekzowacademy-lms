import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Award, BookOpen, CreditCard, PlayCircle, TrendingUp, Video } from "lucide-react";
import { PageHeader, StatCard } from "@/components/layout/dashboard-parts";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, PageLoading } from "@/components/states/states";
import { MyCourseCard } from "@/features/learning/components/my-course-card";
import { getMyCourses } from "@/features/learning/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <StudentDashboard />
    </Suspense>
  );
}

async function StudentDashboard() {
  const access = await requirePortal("student", "/student/dashboard");
  if (!access.ok) return null; // PortalGate renders the denial state.
  const firstName = access.user.fullName.split(" ")[0] || "there";
  const courses = await getMyCourses(access.user.id);

  const totalRequired = courses.reduce((n, c) => n + c.progress.total, 0);
  const totalDone = courses.reduce((n, c) => n + c.progress.completed, 0);
  const overall = totalRequired ? Math.round((totalDone / totalRequired) * 100) : null;
  const inProgress = courses.filter((c) => c.progress.percent < 100).slice(0, 2);

  return (
    <>
      <PageHeader title={`Welcome, ${firstName}`} description="Here's an overview of your learning." />
      <section aria-label="Learning summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Enrolled courses" value={courses.length} icon={BookOpen} />
        <StatCard
          label="Overall progress"
          value={overall === null ? null : `${overall}%`}
          icon={TrendingUp}
          note={overall === null ? undefined : `${totalDone} of ${totalRequired} required lessons`}
        />
        <StatCard label="Certificates" value={null} icon={Award} note="Available with certificates" />
        <StatCard label="Active plans" value={null} icon={CreditCard} note="Available with payments" />
      </section>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section aria-labelledby="continue-learning" className="xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="continue-learning" className="text-base font-semibold">
              Continue learning
            </h2>
            {courses.length ? (
              <Link href="/student/courses" className="text-sm font-medium text-brand-blue-deep hover:underline">
                All my courses
              </Link>
            ) : null}
          </div>
          {inProgress.length ? (
            <div className="grid gap-6 sm:grid-cols-2">
              {inProgress.map((c) => (
                <MyCourseCard key={c.enrollmentId} course={c} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={PlayCircle}
              title={courses.length ? "You've finished all your courses" : "No courses yet"}
              description={
                courses.length
                  ? "Great work. Find your next course in the catalogue."
                  : "Courses you enrol in will appear here so you can pick up where you left off."
              }
              action={
                <Link href="/courses" className={buttonVariants({ variant: "outline" })}>
                  Browse courses
                </Link>
              }
            />
          )}
        </section>
        <section aria-labelledby="upcoming-classes">
          <h2 id="upcoming-classes" className="mb-3 text-base font-semibold">
            Upcoming classes
          </h2>
          <EmptyState icon={Video} title="No live classes scheduled" />
        </section>
      </div>
    </>
  );
}
