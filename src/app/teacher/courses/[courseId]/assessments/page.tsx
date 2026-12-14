import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { z } from "zod";
import { buttonVariants } from "@/components/ui/button";
import { PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { Card } from "@/features/teaching/components/form-kit";
import { listCourseAssessments } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Assessments" };

export default function AssessmentsPage({ params }: PageProps<"/teacher/courses/[courseId]/assessments">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Assessments params={params} />
    </Suspense>
  );
}

function Pill({ on }: { on: boolean }) {
  return <span className={on ? "rounded-full bg-success/10 px-2 py-0.5 text-xs text-success" : "rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"}>{on ? "Published" : "Draft"}</span>;
}

async function Assessments({ params }: { params: PageProps<"/teacher/courses/[courseId]/assessments">["params"] }) {
  const { courseId } = await params;
  if (!z.uuid().safeParse(courseId).success) notFound();
  const access = await requirePortal("teacher", `/teacher/courses/${courseId}/assessments`);
  if (!access.ok) return null;
  const { assignments, quizzes } = await listCourseAssessments(courseId);
  const base = `/teacher/courses/${courseId}`;
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card
        title="Assignments"
        actions={
          <Link href={`${base}/assignments/new`} className={buttonVariants({ variant: "outline", className: "h-9 px-3" })}>
            <Plus aria-hidden="true" />
            New assignment
          </Link>
        }
      >
        {assignments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No assignments yet.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {assignments.map((a) => (
              <li key={a.id}>
                <Link href={`${base}/assignments/${a.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-sm hover:bg-muted/50">
                  <span className="flex-1 font-medium">{a.title}</span>
                  <span className="text-muted-foreground">{a.dueAt ? <LocalTime iso={a.dueAt} dateOnly /> : "No due date"}</span>
                  <span className="text-muted-foreground">
                    {a.submissions} submitted{a.toGrade ? ` · ${a.toGrade} to grade` : ""}
                  </span>
                  <Pill on={a.published} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card
        title="Quizzes"
        actions={
          <Link href={`${base}/quizzes/new`} className={buttonVariants({ variant: "outline", className: "h-9 px-3" })}>
            <Plus aria-hidden="true" />
            New quiz
          </Link>
        }
      >
        {quizzes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No quizzes yet.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {quizzes.map((q) => (
              <li key={q.id}>
                <Link href={`${base}/quizzes/${q.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-sm hover:bg-muted/50">
                  <span className="flex-1 font-medium">{q.title}</span>
                  <span className="text-muted-foreground">
                    {q.questions} question{q.questions === 1 ? "" : "s"} · pass {q.passPercentage}%
                  </span>
                  <Pill on={q.published} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
