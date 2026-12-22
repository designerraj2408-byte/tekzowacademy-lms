import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookOpen } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, PageLoading } from "@/components/states/states";
import { MyCourseCard } from "@/features/learning/components/my-course-card";
import { getMyCourses } from "@/features/learning/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "My Courses" };

export default function MyCoursesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <MyCourses />
    </Suspense>
  );
}

async function MyCourses() {
  const access = await requirePortal("student", "/student/courses");
  if (!access.ok) return null;
  const courses = await getMyCourses(access.user.id);

  return (
    <>
      <PageHeader title="My Courses" description="Courses you're enrolled in." />
      {courses.length === 0 ? (
        <EmptyState
          art="courses"
          icon={BookOpen}
          title="You haven't enrolled in a course yet"
          description="Browse the catalogue to find your first course."
          action={
            <Link href="/courses" className={buttonVariants()}>
              Browse courses
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => (
            <MyCourseCard key={c.enrollmentId} course={c} />
          ))}
        </div>
      )}
    </>
  );
}
