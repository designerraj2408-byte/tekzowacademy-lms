import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { QuizRunner } from "@/features/assessments/components/quiz-runner";
import { getOpenAttempt } from "@/features/assessments/queries";
import type { Answers } from "@/features/assessments/quiz";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Quiz attempt" };

export default function AttemptPage({ params }: PageProps<"/student/quizzes/[quizId]/attempt/[attemptId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Attempt params={params} />
    </Suspense>
  );
}

async function Attempt({ params }: { params: PageProps<"/student/quizzes/[quizId]/attempt/[attemptId]">["params"] }) {
  const { quizId, attemptId } = await params;
  if (!z.uuid().safeParse(quizId).success || !z.uuid().safeParse(attemptId).success) notFound();
  const access = await requirePortal("student", `/student/quizzes/${quizId}`);
  if (!access.ok) return null;
  const attempt = await getOpenAttempt(attemptId);
  if (!attempt || attempt.quiz_id !== quizId) notFound();
  if (attempt.submitted) redirect(`/student/quizzes/${quizId}/review/${attemptId}`);

  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <div>
        <p className="text-sm text-muted-foreground">Attempt {attempt.attempt_number}</p>
        <h1 className="text-2xl font-semibold tracking-tight">{attempt.title}</h1>
      </div>
      <QuizRunner
        quizId={quizId}
        attemptId={attemptId}
        questions={attempt.questions}
        initialAnswers={(attempt.answers ?? {}) as Answers}
        expiresAt={attempt.expires_at}
      />
    </div>
  );
}
