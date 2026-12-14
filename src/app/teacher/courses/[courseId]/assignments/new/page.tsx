import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { AssignmentForm } from "@/features/teaching/components/assignment-form";
import { Card } from "@/features/teaching/components/form-kit";
import { listCourseLessonsForSelect } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "New assignment" };

export default function NewAssignmentPage({ params }: PageProps<"/teacher/courses/[courseId]/assignments/new">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <New params={params} />
    </Suspense>
  );
}

async function New({ params }: { params: PageProps<"/teacher/courses/[courseId]/assignments/new">["params"] }) {
  const { courseId } = await params;
  if (!z.uuid().safeParse(courseId).success) notFound();
  const access = await requirePortal("teacher", `/teacher/courses/${courseId}/assignments/new`);
  if (!access.ok) return null;
  const lessons = await listCourseLessonsForSelect(courseId);
  return (
    <div className="max-w-3xl">
      <Card title="New assignment">
        <AssignmentForm courseId={courseId} assignment={null} lessons={lessons} timezone={access.user.timezone} />
      </Card>
    </div>
  );
}
