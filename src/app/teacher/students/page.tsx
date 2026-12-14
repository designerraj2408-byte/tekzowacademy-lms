import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { RosterTable } from "@/features/teaching/components/roster-table";
import { getRoster, listTeachingCourses } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Students" };

export default function TeacherStudentsPage(props: PageProps<"/teacher/students">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Students {...props} />
    </Suspense>
  );
}

async function Students({ searchParams }: PageProps<"/teacher/students">) {
  const access = await requirePortal("teacher", "/teacher/students");
  if (!access.ok) return null;
  const courses = await listTeachingCourses(access.user.id);
  const sp = await searchParams;
  const selected = courses.find((c) => c.id === sp.course) ?? courses[0];
  const rows = selected ? await getRoster(selected.id) : [];
  return (
    <>
      <PageHeader title="Students" description="Learners enrolled in your courses and how far they've got." />
      {!selected ? (
        <EmptyState icon={Users} title="No courses yet" description="Students appear here once they enrol in one of your courses." />
      ) : (
        <div className="grid gap-4">
          <nav aria-label="Choose course" className="flex flex-wrap gap-2">
            {courses.map((c) => (
              <Link
                key={c.id}
                href={`/teacher/students?course=${c.id}`}
                aria-current={c.id === selected.id ? "page" : undefined}
                className={cn("rounded-full border px-3 py-1 text-sm", c.id === selected.id ? "border-brand-navy bg-brand-navy text-white" : "bg-card hover:bg-muted")}
              >
                {c.title} <span className="opacity-70">({c.studentCount})</span>
              </Link>
            ))}
          </nav>
          <RosterTable rows={rows} />
        </div>
      )}
    </>
  );
}
