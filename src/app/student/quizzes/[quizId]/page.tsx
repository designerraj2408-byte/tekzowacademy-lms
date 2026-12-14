import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { StatusBadge } from "@/features/assessments/components/status-badge";
import { startQuizAction } from "@/features/assessments/actions";
import { getQuizOverview } from "@/features/assessments/queries";
import { toParagraphs } from "@/features/learning/content";
import { requirePortal } from "@/lib/auth/session";
import { requestNow } from "@/lib/time";

export const metadata: Metadata = { title: "Quiz" };

export default function QuizPage(props: PageProps<"/student/quizzes/[quizId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Quiz {...props} />
    </Suspense>
  );
}

async function Quiz({ params, searchParams }: PageProps<"/student/quizzes/[quizId]">) {
  const { quizId } = await params;
  if (!z.uuid().safeParse(quizId).success) notFound();
  const access = await requirePortal("student", `/student/quizzes/${quizId}`);
  if (!access.ok) return null;
  const data = await getQuizOverview(quizId, access.user.id);
  if (!data) notFound();
  const { quiz, attempts } = data;
  const sp = await searchParams;
  const errorParam = typeof sp.error === "string" ? sp.error : null;
  const error = errorParam === "unavailable" ? "This quiz isn't available right now." : errorParam;

  const now = requestNow();
  const open = attempts.find((a) => !a.submitted_at && (!a.expires_at || new Date(a.expires_at).getTime() > now));
  const submitted = attempts.filter((a) => a.submitted_at);
  // Every attempt except a still-running one counts (an expired one is closed on the next start).
  const left = quiz.max_attempts === null ? null : Math.max(0, quiz.max_attempts - attempts.filter((a) => a !== open).length);
  const canStart = Boolean(open) || left === null || left > 0;

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <div>
        <Link href="/student/quizzes" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Quizzes
        </Link>
        <p className="mt-3 text-sm text-muted-foreground">{quiz.courses.title}</p>
        <h1 className="text-2xl font-semibold tracking-tight">{quiz.title}</h1>
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <div className="flex gap-1">
            <dt className="text-muted-foreground">Pass mark</dt>
            <dd className="font-medium">{quiz.pass_percentage}%</dd>
          </div>
          <div className="flex gap-1">
            <dt className="text-muted-foreground">Time limit</dt>
            <dd className="font-medium">{quiz.time_limit_seconds ? `${Math.round(quiz.time_limit_seconds / 60)} min` : "None"}</dd>
          </div>
          <div className="flex gap-1">
            <dt className="text-muted-foreground">Attempts</dt>
            <dd className="font-medium">
              {submitted.length}
              {quiz.max_attempts ? ` of ${quiz.max_attempts}` : " (unlimited)"}
            </dd>
          </div>
        </dl>
      </div>

      {quiz.instructions ? (
        <section className="grid gap-2 rounded-xl border bg-card p-5 text-sm leading-relaxed">
          {toParagraphs(quiz.instructions).map((p, i) => (
            <p key={i} className="whitespace-pre-line">
              {p}
            </p>
          ))}
        </section>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {canStart ? (
        <form action={startQuizAction}>
          <input type="hidden" name="quizId" value={quiz.id} />
          <Button type="submit" className="h-11 px-6">
            {open ? "Resume attempt" : submitted.length ? "Try again" : "Start quiz"}
          </Button>
          {quiz.time_limit_seconds && !open ? (
            <p className="mt-2 text-xs text-muted-foreground">The timer starts as soon as you begin.</p>
          ) : null}
        </form>
      ) : (
        <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">You have used all your attempts for this quiz.</p>
      )}

      {submitted.length ? (
        <section className="grid gap-3">
          <h2 className="font-semibold">Your attempts</h2>
          <ul className="divide-y rounded-xl border bg-card">
            {submitted.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 text-sm">
                <span className="font-medium">Attempt {a.attempt_number}</span>
                <span className="text-muted-foreground">
                  <LocalTime iso={a.submitted_at!} />
                </span>
                <span className="flex-1">
                  {Number(a.score)}/{Number(a.max_score)} ({Number(a.percentage)}%)
                </span>
                <StatusBadge tone={a.passed ? "passed" : "failed"}>{a.passed ? "Passed" : "Not passed"}</StatusBadge>
                <Link href={`/student/quizzes/${quiz.id}/review/${a.id}`} className="font-medium text-brand-blue-deep hover:underline">
                  Review
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
