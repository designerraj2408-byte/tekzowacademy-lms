import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { Card } from "@/features/teaching/components/form-kit";
import { QuestionList, QuizSettingsForm } from "@/features/teaching/components/quiz-builder";
import { getQuizForEditing, listCourseLessonsForSelect } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Edit quiz" };
type P = PageProps<"/teacher/courses/[courseId]/quizzes/[quizId]">;

export default function EditQuizPage({ params }: P) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Edit params={params} />
    </Suspense>
  );
}

async function Edit({ params }: { params: P["params"] }) {
  const { courseId, quizId } = await params;
  if (!z.uuid().safeParse(courseId).success || !z.uuid().safeParse(quizId).success) notFound();
  const access = await requirePortal("teacher", `/teacher/courses/${courseId}/quizzes/${quizId}`);
  if (!access.ok) return null;
  const [quiz, lessons] = await Promise.all([getQuizForEditing(courseId, quizId), listCourseLessonsForSelect(courseId)]);
  if (!quiz) notFound();
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
      <Card title={`Questions (${quiz.quiz_questions.length})`} description="Correct answers are never sent to students while they take the quiz.">
        <QuestionList courseId={courseId} quizId={quizId} questions={quiz.quiz_questions} />
      </Card>
      <div className="grid content-start">
        <Card title="Quiz settings">
          <QuizSettingsForm courseId={courseId} quiz={quiz} lessons={lessons} />
        </Card>
      </div>
    </div>
  );
}
