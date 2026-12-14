import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { Card } from "@/features/teaching/components/form-kit";
import { QuizSettingsForm } from "@/features/teaching/components/quiz-builder";
import { listCourseLessonsForSelect } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "New quiz" };

export default function NewQuizPage({ params }: PageProps<"/teacher/courses/[courseId]/quizzes/new">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <New params={params} />
    </Suspense>
  );
}

async function New({ params }: { params: PageProps<"/teacher/courses/[courseId]/quizzes/new">["params"] }) {
  const { courseId } = await params;
  if (!z.uuid().safeParse(courseId).success) notFound();
  const access = await requirePortal("teacher", `/teacher/courses/${courseId}/quizzes/new`);
  if (!access.ok) return null;
  const lessons = await listCourseLessonsForSelect(courseId);
  return (
    <div className="max-w-3xl">
      <Card title="New quiz" description="Create the quiz, then add questions. It stays a draft until you publish it.">
        <QuizSettingsForm courseId={courseId} quiz={null} lessons={lessons} />
      </Card>
    </div>
  );
}
