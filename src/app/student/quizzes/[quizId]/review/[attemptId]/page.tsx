import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { StatusBadge } from "@/features/assessments/components/status-badge";
import { getAttemptReview } from "@/features/assessments/queries";
import { isAnswerCorrect } from "@/features/assessments/quiz";
import { requirePortal } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Quiz results" };

export default function ReviewPage({ params }: PageProps<"/student/quizzes/[quizId]/review/[attemptId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Review params={params} />
    </Suspense>
  );
}

async function Review({ params }: { params: PageProps<"/student/quizzes/[quizId]/review/[attemptId]">["params"] }) {
  const { quizId, attemptId } = await params;
  if (!z.uuid().safeParse(quizId).success || !z.uuid().safeParse(attemptId).success) notFound();
  const access = await requirePortal("student", `/student/quizzes/${quizId}`);
  if (!access.ok) return null;
  const r = await getAttemptReview(attemptId);
  if (!r || r.quiz_id !== quizId) notFound();

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <Link href={`/student/quizzes/${quizId}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to quiz
      </Link>
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-6">
        <div>
          <h1 className="text-xl font-semibold">Your result</h1>
          <p className="mt-1 text-3xl font-semibold tabular-nums">
            {Number(r.percentage)}%{" "}
            <span className="text-base font-normal text-muted-foreground">
              ({Number(r.score)} of {Number(r.max_score)} points)
            </span>
          </p>
        </div>
        <StatusBadge tone={r.passed ? "passed" : "failed"}>{r.passed ? "Passed" : "Not passed"}</StatusBadge>
      </section>

      <ol className="grid gap-4">
        {r.questions.map((q, i) => {
          const given = r.answers[q.id] ?? [];
          const right = isAnswerCorrect(given, q.correct);
          return (
            <li key={q.id} className="rounded-xl border bg-card p-5">
              <p className="flex items-start gap-2">
                {right ? (
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-label="Correct" />
                ) : (
                  <XCircle className="mt-0.5 size-5 shrink-0 text-destructive" aria-label="Incorrect" />
                )}
                <span>
                  <span className="block text-xs text-muted-foreground">Question {i + 1}</span>
                  <span className="font-medium whitespace-pre-line">{q.prompt}</span>
                </span>
              </p>
              <ul className="mt-3 grid gap-2">
                {q.options.map((o) => {
                  const isCorrect = q.correct.includes(o.id);
                  const picked = given.includes(o.id);
                  return (
                    <li
                      key={o.id}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-lg border p-3 text-sm",
                        isCorrect && "border-success/40 bg-success/5",
                        picked && !isCorrect && "border-destructive/40 bg-destructive/5",
                      )}
                    >
                      <span className="whitespace-pre-line">{o.text}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {picked ? "Your answer" : ""}
                        {picked && isCorrect ? " · " : ""}
                        {isCorrect ? "Correct answer" : ""}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {q.explanation ? <p className="mt-3 rounded-lg bg-muted p-3 text-sm whitespace-pre-line">{q.explanation}</p> : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
