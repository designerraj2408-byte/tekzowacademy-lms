import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FileQuestion } from "lucide-react";
import { PageBanner } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { StatusBadge } from "@/features/assessments/components/status-badge";
import { listMyQuizzes } from "@/features/assessments/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Quizzes" };

export default function QuizzesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Quizzes />
    </Suspense>
  );
}

async function Quizzes() {
  const access = await requirePortal("student", "/student/quizzes");
  if (!access.ok) return null;
  const items = await listMyQuizzes(access.user.id);
  return (
    <>
      <PageBanner crumb="Quizzes" title="Your" accent="Quizzes" art="/brand/art/clipboard.webp" artKind="object" description="Check your understanding. Scores are calculated on the server." />
      {items.length === 0 ? (
        <EmptyState art="generic" icon={FileQuestion} title="No quizzes yet" description="Quizzes from your courses will appear here." />
      ) : (
        <ul className="divide-y surface">
          {items.map((q) => (
            <li key={q.id}>
              <Link
                href={`/student/quizzes/${q.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{q.title}</span>
                  <span className="block text-sm text-muted-foreground">{q.courseTitle}</span>
                </span>
                <span className="text-sm text-muted-foreground">
                  {q.attemptsUsed} {q.maxAttempts ? `of ${q.maxAttempts}` : ""} attempt{q.attemptsUsed === 1 && !q.maxAttempts ? "" : "s"}
                  {q.bestPercentage !== null ? ` · best ${Number(q.bestPercentage)}%` : ""}
                </span>
                {q.attemptsUsed === 0 ? (
                  <StatusBadge tone="todo">Not started</StatusBadge>
                ) : q.passed ? (
                  <StatusBadge tone="passed">Passed</StatusBadge>
                ) : (
                  <StatusBadge tone="failed">Not passed yet</StatusBadge>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
