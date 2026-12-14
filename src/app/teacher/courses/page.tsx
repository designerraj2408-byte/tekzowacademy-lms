import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { FolderKanban, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, PageLoading } from "@/components/states/states";
import { CourseStatusBadge } from "@/features/teaching/components/course-status-badge";
import { listTeachingCourses } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";
import { publicStorageUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "My courses" };

export default function TeacherCoursesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Courses />
    </Suspense>
  );
}

async function Courses() {
  const access = await requirePortal("teacher", "/teacher/courses");
  if (!access.ok) return null;
  const courses = await listTeachingCourses(access.user.id);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader title="My courses" description="Build courses, then submit them for admin review to publish." />
        <Link href="/teacher/courses/new" className={buttonVariants({ className: "h-10 px-4" })}>
          <Plus aria-hidden="true" />
          New course
        </Link>
      </div>
      {courses.length === 0 ? (
        <EmptyState icon={FolderKanban} title="No courses yet" description="Create your first course to start building lessons." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => {
            const img = publicStorageUrl("course-thumbnails", c.thumbnailPath);
            return (
              <li key={c.id}>
                <Link
                  href={`/teacher/courses/${c.id}`}
                  className="flex h-full flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <div className="relative aspect-video bg-gradient-to-br from-brand-navy to-brand-blue-deep">
                    {img ? <Image src={img} alt="" fill sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" /> : null}
                  </div>
                  <div className="grid flex-1 gap-2 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <CourseStatusBadge status={c.status} />
                      {c.categoryName ? <span className="text-xs text-muted-foreground">{c.categoryName}</span> : null}
                    </div>
                    <p className="font-semibold">{c.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {c.lessonCount} lesson{c.lessonCount === 1 ? "" : "s"} · {c.studentCount} student{c.studentCount === 1 ? "" : "s"}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
