import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClipboardCheck } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { ReviewForm } from "@/features/teaching/components/review-form";
import { listCoursesInReview } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Course reviews" };

export default function ReviewsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Reviews />
    </Suspense>
  );
}

async function Reviews() {
  const access = await requirePortal("admin", "/admin/reviews");
  if (!access.ok) return null;
  const courses = await listCoursesInReview();
  return (
    <>
      <PageHeader title="Course reviews" description="Courses that teachers have submitted for publishing." />
      {courses.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="Nothing to review" description="Submitted courses will appear here." />
      ) : (
        <ul className="grid gap-4">
          {courses.map((c) => (
            <li key={c.id} className="grid gap-4 rounded-xl border bg-card p-5 lg:grid-cols-[1fr_420px]">
              <div className="grid content-start gap-1">
                <p className="text-xs text-muted-foreground">
                  {c.categories?.name} · submitted <LocalTime iso={c.updated_at} />
                </p>
                <h2 className="text-lg font-semibold">{c.title}</h2>
                <p className="text-sm text-muted-foreground">By {c.course_instructors.map((i) => i.profiles?.full_name || "Teacher").join(", ")}</p>
                {c.short_description ? <p className="mt-1 text-sm">{c.short_description}</p> : null}
                <div className="mt-2 flex flex-wrap gap-4 text-sm font-medium">
                  <Link href={`/teacher/courses/${c.id}`} className="text-brand-blue-deep hover:underline">
                    Open in course builder
                  </Link>
                  <Link href={`/student/learn/${c.id}`} target="_blank" className="text-brand-blue-deep hover:underline">
                    Preview as student
                  </Link>
                </div>
              </div>
              <ReviewForm courseId={c.id} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
