import type { Metadata } from "next";
import { Suspense } from "react";
import { Award, BookOpen, CreditCard, PlayCircle, TrendingUp, Video } from "lucide-react";
import { PageHeader, StatCard } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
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

  return (
    <>
      <PageHeader title={`Welcome, ${firstName}`} description="Here's an overview of your learning." />
      <section aria-label="Learning summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Enrolled courses" value={null} icon={BookOpen} note="Available once enrolment is live" />
        <StatCard label="Overall progress" value={null} icon={TrendingUp} />
        <StatCard label="Certificates" value={null} icon={Award} />
        <StatCard label="Active plans" value={null} icon={CreditCard} />
      </section>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section aria-labelledby="continue-learning" className="xl:col-span-2">
          <h2 id="continue-learning" className="mb-3 text-base font-semibold">
            Continue learning
          </h2>
          <EmptyState
            icon={PlayCircle}
            title="No courses yet"
            description="Courses you enrol in will appear here so you can pick up where you left off."
          />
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
