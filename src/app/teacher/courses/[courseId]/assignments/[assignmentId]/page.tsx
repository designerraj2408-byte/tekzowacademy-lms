import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { AssignmentForm } from "@/features/teaching/components/assignment-form";
import { Card } from "@/features/teaching/components/form-kit";
import { getAssignmentForEditing, listCourseLessonsForSelect } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Edit assignment" };
type P = PageProps<"/teacher/courses/[courseId]/assignments/[assignmentId]">;

export default function EditAssignmentPage({ params }: P) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Edit params={params} />
    </Suspense>
  );
}

async function Edit({ params }: { params: P["params"] }) {
  const { courseId, assignmentId } = await params;
  if (!z.uuid().safeParse(courseId).success || !z.uuid().safeParse(assignmentId).success) notFound();
  const access = await requirePortal("teacher", `/teacher/courses/${courseId}/assignments/${assignmentId}`);
  if (!access.ok) return null;
  const [assignment, lessons] = await Promise.all([getAssignmentForEditing(courseId, assignmentId), listCourseLessonsForSelect(courseId)]);
  if (!assignment) notFound();
  return (
    <div className="grid max-w-3xl gap-3">
      <Link href="/teacher/submissions" className="w-fit text-sm font-medium text-brand-blue-deep hover:underline">
        Grade submissions →
      </Link>
      <Card title="Edit assignment">
        <AssignmentForm courseId={courseId} assignment={assignment} lessons={lessons} timezone={access.user.timezone} />
      </Card>
    </div>
  );
}
