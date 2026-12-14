import type { Metadata } from "next";
import { Suspense } from "react";
import { BookOpen, FolderKanban, Star, TrendingUp, Users } from "lucide-react";
import { PageHeader, StatCard } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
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

  return (
    <>
      <PageHeader title={`Welcome, ${firstName}`} description="Manage your courses and learners." />
      <section aria-label="Teaching summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active courses" value={null} icon={BookOpen} />
        <StatCard label="Total students" value={null} icon={Users} />
        <StatCard label="Average completion" value={null} icon={TrendingUp} />
        <StatCard label="Course rating" value={null} icon={Star} />
      </section>
      <section aria-labelledby="my-courses" className="mt-6">
        <h2 id="my-courses" className="mb-3 text-base font-semibold">
          My courses
        </h2>
        <EmptyState
          icon={FolderKanban}
          title="No courses assigned yet"
          description="Course authoring arrives in a later phase. Assigned courses will be listed here."
        />
      </section>
    </>
  );
}
