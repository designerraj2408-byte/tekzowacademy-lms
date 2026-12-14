import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { z } from "zod";
import { CourseStatusBadge } from "@/features/teaching/components/course-status-badge";
import { CourseTabs, CourseTabsWithPath } from "@/features/teaching/components/course-tabs";
import { getCourseForEditing } from "@/features/teaching/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { canAccessPortal } from "@/lib/permissions/roles";

export default function CourseBuilderLayout({ params, children }: LayoutProps<"/teacher/courses/[courseId]">) {
  return (
    <div className="grid gap-6">
      <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-muted" />}>
        <Header params={params} />
      </Suspense>
      {children}
    </div>
  );
}

async function Header({ params }: { params: LayoutProps<"/teacher/courses/[courseId]">["params"] }) {
  const { courseId } = await params;
  if (!z.uuid().safeParse(courseId).success) notFound();
  const user = await getCurrentUser();
  if (!user || !canAccessPortal(user.roles, "teacher")) return null;
  const course = await getCourseForEditing(courseId);
  if (!course) notFound();
  return (
    <header className="grid gap-4">
      <Link href="/teacher/courses" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        My courses
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{course.title}</h1>
          <CourseStatusBadge status={course.status} />
        </div>
        {course.status === "published" ? (
          <Link href={`/courses/${course.slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue-deep hover:underline">
            <Eye className="size-4" aria-hidden="true" />
            View public page
          </Link>
        ) : null}
      </div>
      {course.status === "published" ? (
        <p className="rounded-lg bg-accent/50 px-3 py-2 text-sm">This course is live. Lesson changes are visible to students as soon as you save.</p>
      ) : course.status === "in_review" ? (
        <p className="rounded-lg bg-warning/10 px-3 py-2 text-sm">Waiting for admin review. You can keep editing; withdraw it from the Publish tab if needed.</p>
      ) : null}
      <Suspense fallback={<CourseTabs courseId={courseId} pathname={null} />}>
        <CourseTabsWithPath courseId={courseId} />
      </Suspense>
    </header>
  );
}
