import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { Card } from "@/features/teaching/components/form-kit";
import { PublishPanel } from "@/features/teaching/components/publish-panel";
import { getCourseForEditing, getReadiness } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Publish" };

export default function PublishPage({ params }: PageProps<"/teacher/courses/[courseId]/publish">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Publish params={params} />
    </Suspense>
  );
}

async function Publish({ params }: { params: PageProps<"/teacher/courses/[courseId]/publish">["params"] }) {
  const { courseId } = await params;
  if (!z.uuid().safeParse(courseId).success) notFound();
  const access = await requirePortal("teacher", `/teacher/courses/${courseId}/publish`);
  if (!access.ok) return null;
  const [course, problems] = await Promise.all([getCourseForEditing(courseId), getReadiness(courseId)]);
  if (!course || problems === null) notFound();
  return (
    <div className="grid max-w-2xl gap-6">
      <Card title="Preview" description="See the course the way an enrolled student will.">
        <Link href={`/student/learn/${courseId}`} target="_blank" className="w-fit text-sm font-medium text-brand-blue-deep hover:underline">
          Open the course player
        </Link>
      </Card>
      <Card title="Submit for review" description="An admin checks the course and publishes it, or sends it back with notes. You'll get a notification either way.">
        {course.isInstructor ? (
          <PublishPanel courseId={courseId} status={course.status} problems={problems} />
        ) : (
          <p className="text-sm text-muted-foreground">Only the course&rsquo;s instructors can submit it. Admins publish from Admin › Course reviews.</p>
        )}
      </Card>
    </div>
  );
}
