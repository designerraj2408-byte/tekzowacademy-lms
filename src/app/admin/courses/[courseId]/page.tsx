import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { setCourseInstructorAction, setCourseStatusAction } from "@/features/admin/actions";
import { AddInstructorForm } from "@/features/admin/components/add-instructor-form";
import { InlineAction } from "@/features/admin/components/inline-action";
import { getCourseAdmin } from "@/features/admin/queries";
import { CourseStatusBadge } from "@/features/teaching/components/course-status-badge";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Course" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function AdminCoursePage({ params }: PageProps<"/admin/courses/[courseId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <CourseDetail params={params} />
    </Suspense>
  );
}

async function CourseDetail({ params }: { params: PageProps<"/admin/courses/[courseId]">["params"] }) {
  const { courseId } = await params;
  const access = await requirePortal("admin", `/admin/courses/${courseId}`);
  if (!access.ok) return null;
  if (!UUID.test(courseId)) notFound();
  const data = await getCourseAdmin(courseId);
  if (!data) notFound();
  const { course, instructors, availableTeachers, missing, activeStudents } = data;
  const fields = { courseId: course.id };

  return (
    <>
      <Link href="/admin/courses" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-brand-blue-deep hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" /> All courses
      </Link>
      <PageHeader title={course.title} description={course.categories?.name} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Status" actions={<CourseStatusBadge status={course.status} />}>
          <dl className="grid grid-cols-[140px_1fr] gap-y-2 text-sm">
            <dt className="text-muted-foreground">Active students</dt>
            <dd className="tabular-nums">{activeStudents}</dd>
            <dt className="text-muted-foreground">Visibility</dt>
            <dd className="capitalize">{course.visibility}</dd>
            <dt className="text-muted-foreground">Created</dt>
            <dd>
              <LocalTime iso={course.created_at} dateOnly />
            </dd>
            <dt className="text-muted-foreground">Published</dt>
            <dd>{course.published_at ? <LocalTime iso={course.published_at} dateOnly /> : "Never"}</dd>
          </dl>

          {(course.status === "draft" || course.status === "in_review") && missing.length > 0 ? (
            <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm">
              <p className="font-medium">Not ready to publish yet:</p>
              <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                {missing.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {(course.status === "draft" || course.status === "in_review") && missing.length === 0 ? (
              <InlineAction action={setCourseStatusAction} fields={{ ...fields, status: "published" }} label="Publish now" variant="default" />
            ) : null}
            {course.status === "in_review" ? (
              <Link href="/admin/reviews" className="inline-flex h-7 items-center rounded-lg border px-2.5 text-[0.8rem] font-medium hover:bg-muted">
                Review with notes
              </Link>
            ) : null}
            {course.status !== "archived" ? (
              <InlineAction
                action={setCourseStatusAction}
                fields={{ ...fields, status: "archived" }}
                label="Archive"
                variant="destructive"
                confirm="Archive this course? It disappears from the catalogue and nobody new can enrol. Enrolled students keep their access."
              />
            ) : (
              <InlineAction action={setCourseStatusAction} fields={{ ...fields, status: "draft" }} label="Restore to draft" />
            )}
          </div>

          <div className="flex flex-wrap gap-4 border-t pt-3 text-sm font-medium">
            <Link href={`/teacher/courses/${course.id}`} className="text-brand-blue-deep hover:underline">
              Open in course builder
            </Link>
            {course.status === "published" ? (
              <Link href={`/courses/${course.slug}`} target="_blank" className="text-brand-blue-deep hover:underline">
                View public page
              </Link>
            ) : null}
          </div>
        </Card>

        <Card title="Teachers" description="Assigned teachers can edit the course, grade work and run live classes.">
          {instructors.length === 0 ? (
            <p className="text-sm text-muted-foreground">No teacher assigned.</p>
          ) : (
            <ul className="grid gap-2">
              {instructors.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                  <Link href={`/admin/users/${i.id}`} className="text-sm font-medium hover:underline">
                    {i.name}
                  </Link>
                  <InlineAction
                    action={setCourseInstructorAction}
                    fields={{ ...fields, userId: i.id, add: "0" }}
                    label="Remove"
                    variant="ghost"
                    confirm={`Remove ${i.name} from this course?`}
                  />
                </li>
              ))}
            </ul>
          )}
          {availableTeachers.length ? (
            <div className="border-t pt-4">
              <AddInstructorForm courseId={course.id} teachers={availableTeachers} />
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">To assign someone new, first give them the Teacher role on the Users page.</p>
          )}
        </Card>
      </div>
    </>
  );
}
