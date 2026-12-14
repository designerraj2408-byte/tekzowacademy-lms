import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { BookOpen, ClipboardCheck, FolderKanban, TrendingUp, Users } from "lucide-react";
import { PageHeader, StatCard } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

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
  // RLS limits both counts to courses this teacher instructs.
  const supabase = await createClient();
  const [{ count: courseCount }, { count: toGrade }] = await Promise.all([
    supabase.from("course_instructors").select("course_id", { count: "exact", head: true }).eq("instructor_id", access.user.id),
    supabase.from("assignment_submissions").select("id", { count: "exact", head: true }).eq("status", "submitted"),
  ]);

  return (
    <>
      <PageHeader title={`Welcome, ${firstName}`} description="Manage your courses and learners." />
      <section aria-label="Teaching summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Assigned courses" value={courseCount ?? null} icon={BookOpen} />
        <StatCard label="Total students" value={null} icon={Users} />
        <StatCard label="Average completion" value={null} icon={TrendingUp} />
        <Link href="/teacher/submissions" className="rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
          <StatCard label="Submissions to grade" value={toGrade ?? null} icon={ClipboardCheck} />
        </Link>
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
