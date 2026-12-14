import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { SubmissionFileLink } from "@/features/assessments/components/file-link";
import { GradeForm } from "@/features/assessments/components/grade-form";
import { StatusBadge } from "@/features/assessments/components/status-badge";
import { getSubmissionForGrading } from "@/features/assessments/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Grade submission" };

export default function GradePage({ params }: PageProps<"/teacher/submissions/[submissionId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Grade params={params} />
    </Suspense>
  );
}

async function Grade({ params }: { params: PageProps<"/teacher/submissions/[submissionId]">["params"] }) {
  const { submissionId } = await params;
  if (!z.uuid().safeParse(submissionId).success) notFound();
  const access = await requirePortal("teacher", `/teacher/submissions/${submissionId}`);
  if (!access.ok) return null;
  // RLS: only instructors of the course (or admins) can read it.
  const s = await getSubmissionForGrading(submissionId);
  if (!s) notFound();
  const a = s.assignments;

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <div>
        <Link href="/teacher/submissions" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Submissions
        </Link>
        <p className="mt-3 text-sm text-muted-foreground">
          {a.courses.title} · {a.title}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">{s.profiles?.full_name || "Student"}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span>
            Submitted <LocalTime iso={s.submitted_at} />
          </span>
          {s.submission_count > 1 ? <span>Attempt {s.submission_count}</span> : null}
          {s.is_late ? <StatusBadge tone="late">Late</StatusBadge> : null}
          {s.status === "graded" ? <StatusBadge tone="graded">Graded</StatusBadge> : null}
        </p>
      </div>

      <section className="grid gap-3 rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Student&rsquo;s work</h2>
        {s.text_answer ? <p className="text-sm whitespace-pre-line">{s.text_answer}</p> : null}
        {s.file_name ? <SubmissionFileLink submissionId={s.id} name={s.file_name} size={s.file_size} /> : null}
        {!s.text_answer && !s.file_name ? <p className="text-sm text-muted-foreground">No content.</p> : null}
      </section>

      <section className="grid gap-3 rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Grade</h2>
        <GradeForm submissionId={s.id} maxScore={a.max_score} score={s.score === null ? null : Number(s.score)} feedback={s.feedback} />
      </section>
    </div>
  );
}
