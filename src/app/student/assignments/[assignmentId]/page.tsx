import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { SubmissionFileLink } from "@/features/assessments/components/file-link";
import { StatusBadge } from "@/features/assessments/components/status-badge";
import { SubmissionForm } from "@/features/assessments/components/submission-form";
import { getAssignmentForStudent } from "@/features/assessments/queries";
import { toParagraphs } from "@/features/learning/content";
import { requirePortal } from "@/lib/auth/session";
import { requestNow } from "@/lib/time";

export const metadata: Metadata = { title: "Assignment" };

export default function AssignmentPage({ params }: PageProps<"/student/assignments/[assignmentId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Assignment params={params} />
    </Suspense>
  );
}

async function Assignment({ params }: { params: PageProps<"/student/assignments/[assignmentId]">["params"] }) {
  const { assignmentId } = await params;
  if (!z.uuid().safeParse(assignmentId).success) notFound();
  const access = await requirePortal("student", `/student/assignments/${assignmentId}`);
  if (!access.ok) return null;
  const data = await getAssignmentForStudent(assignmentId, access.user.id);
  if (!data) notFound();
  const { assignment: a, submission: s } = data;

  const now = requestNow();
  const pastDue = a.due_at ? new Date(a.due_at).getTime() < now : false;
  const graded = s?.status === "graded";
  const canSubmit = (!s || a.allow_resubmission) && (!pastDue || a.allow_late);

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <div>
        <Link href="/student/assignments" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Assignments
        </Link>
        <p className="mt-3 text-sm text-muted-foreground">{a.courses.title}</p>
        <h1 className="text-2xl font-semibold tracking-tight">{a.title}</h1>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span>
            {a.due_at ? (
              <>
                Due <LocalTime iso={a.due_at} />
                {pastDue ? (a.allow_late ? " (late submissions accepted)" : " (closed)") : ""}
              </>
            ) : (
              "No due date"
            )}
          </span>
          <span>Max score {a.max_score}</span>
          {a.allow_resubmission ? <span>Resubmission allowed</span> : null}
        </p>
      </div>

      {a.instructions ? (
        <section className="grid gap-3 rounded-xl border bg-card p-5 text-sm leading-relaxed">
          <h2 className="font-semibold">Instructions</h2>
          {toParagraphs(a.instructions).map((p, i) => (
            <p key={i} className="whitespace-pre-line">
              {p}
            </p>
          ))}
        </section>
      ) : null}

      {s ? (
        <section className="grid gap-3 rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Your submission</h2>
            {graded ? (
              <StatusBadge tone="graded">Graded</StatusBadge>
            ) : (
              <StatusBadge tone={s.is_late ? "late" : "submitted"}>{s.is_late ? "Submitted late" : "Awaiting review"}</StatusBadge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Submitted <LocalTime iso={s.submitted_at} />
            {s.submission_count > 1 ? ` · attempt ${s.submission_count}` : ""}
          </p>
          {s.text_answer ? <p className="text-sm whitespace-pre-line">{s.text_answer}</p> : null}
          {s.file_name ? <SubmissionFileLink submissionId={s.id} name={s.file_name} size={s.file_size} /> : null}
          {graded ? (
            <div className="mt-2 rounded-lg bg-success/5 p-4">
              <p className="text-lg font-semibold">
                {Number(s.score)} <span className="text-sm font-normal text-muted-foreground">/ {a.max_score}</span>
              </p>
              {s.feedback ? <p className="mt-2 text-sm whitespace-pre-line">{s.feedback}</p> : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {canSubmit ? (
        <section className="grid gap-3 rounded-xl border bg-card p-5">
          <h2 className="font-semibold">{s ? "Resubmit" : "Submit your work"}</h2>
          {s && graded ? (
            <p className="text-sm text-warning">Resubmitting replaces your graded work and clears the current grade.</p>
          ) : null}
          <SubmissionForm
            assignmentId={a.id}
            allowText={a.allow_text}
            allowedTypes={a.allowed_file_types}
            maxBytes={a.max_file_size}
            initialText={s?.text_answer ?? ""}
            isResubmission={Boolean(s)}
          />
        </section>
      ) : !s ? (
        <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">The due date has passed and this assignment is closed.</p>
      ) : null}
    </div>
  );
}
