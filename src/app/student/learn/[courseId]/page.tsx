import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { BookOpen } from "lucide-react";
import { z } from "zod";
import { EmptyState, PageLoading } from "@/components/states/states";
import { getResumeLessonId } from "@/features/learning/queries";
import { requirePortal } from "@/lib/auth/session";

/** /student/learn/[courseId] → resume where the student left off. */
export default function CourseResumePage({ params }: PageProps<"/student/learn/[courseId]">) {
  return (
    <Suspense fallback={<PageLoading label="Opening course…" />}>
      <Resume params={params} />
    </Suspense>
  );
}

async function Resume({ params }: { params: PageProps<"/student/learn/[courseId]">["params"] }) {
  const { courseId } = await params;
  if (!z.uuid().safeParse(courseId).success) notFound();
  const access = await requirePortal("student", `/student/learn/${courseId}`);
  if (!access.ok) return null;

  const lessonId = await getResumeLessonId(courseId);
  if (lessonId) redirect(`/student/learn/${courseId}/${lessonId}`);
  return (
    <EmptyState
      icon={BookOpen}
      title="No lessons available yet"
      description="This course doesn't have any lessons you can open yet. Check back soon."
    />
  );
}
