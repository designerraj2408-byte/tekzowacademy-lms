"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { checkFile, safeFileName } from "./files";
import { parseSafeQuestions, sanitizeAnswers, type Answers } from "./quiz";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const uuid = z.uuid();
const BUCKET = "assignment-submissions";

async function activeUser() {
  const user = await getCurrentUser();
  return user && user.status === "active" ? user : null;
}

/** Postgres error → message safe to show. */
function friendly(error: { code?: string; message: string }, fallback: string) {
  if (error.code === "P0001" || error.code === "22023") return error.message;
  if (error.code === "42501") return "You don't have permission to do that.";
  return fallback;
}

/* ------------------------------------------------------------------------ */
/* Assignment upload + submit (spec 8.4)                                     */
/* ------------------------------------------------------------------------ */

const uploadSchema = z.object({
  assignmentId: uuid,
  fileName: z.string().min(1).max(255),
  fileSize: z.number().int().positive(),
});

/** Validates the file against the assignment's rules, then issues a signed upload URL. */
export async function createSubmissionUploadAction(
  input: z.input<typeof uploadSchema>,
): Promise<Result<{ path: string; token: string }>> {
  const parsed = uploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid file." };
  const user = await activeUser();
  if (!user) return { ok: false, error: "Please log in again." };

  // RLS: returns the assignment only if published and the user is enrolled.
  const supabase = await createClient();
  const { data: a } = await supabase
    .from("assignments")
    .select("id, allowed_file_types, max_file_size, is_published")
    .eq("id", parsed.data.assignmentId)
    .maybeSingle();
  if (!a || !a.is_published) return { ok: false, error: "This assignment isn't open." };

  const check = checkFile(
    { name: parsed.data.fileName, size: parsed.data.fileSize },
    { allowedTypes: a.allowed_file_types, maxBytes: a.max_file_size },
  );
  if (!check.ok) return check;

  const path = `${user.id}/${a.id}/${randomUUID()}-${safeFileName(parsed.data.fileName)}`;
  const admin = createAdminClient();
  const { data, error } = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "Couldn't prepare the upload. Please try again." };
  return { ok: true, path, token: data.token };
}

const submitSchema = z.object({
  assignmentId: uuid,
  text: z.string().max(50_000).optional(),
  filePath: z.string().max(512).optional(),
  fileName: z.string().max(255).optional(),
});

export async function submitAssignmentAction(input: z.input<typeof submitSchema>): Promise<Result> {
  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid submission." };
  const user = await activeUser();
  if (!user) return { ok: false, error: "Please log in again." };
  const { assignmentId, filePath } = parsed.data;
  const text = parsed.data.text?.trim() || null;

  const supabase = await createClient();
  const { data: a } = await supabase
    .from("assignments")
    .select("id, allowed_file_types, max_file_size, allow_text")
    .eq("id", assignmentId)
    .maybeSingle();
  if (!a) return { ok: false, error: "This assignment isn't open." };
  if (!text && !filePath) return { ok: false, error: "Add a written answer or attach a file." };
  if (text && !a.allow_text) return { ok: false, error: "This assignment accepts files only." };

  let fileMeta: { file_path: string; file_name: string; file_size: number } | null = null;
  if (filePath) {
    // The path must be in the caller's own folder for this assignment…
    const prefix = `${user.id}/${assignmentId}/`;
    if (!filePath.startsWith(prefix) || filePath.includes("..")) return { ok: false, error: "Invalid file." };
    // …and the uploaded object must exist and satisfy the rules (server-side check).
    const admin = createAdminClient();
    const name = filePath.slice(prefix.length);
    const { data: listed } = await admin.storage.from(BUCKET).list(`${user.id}/${assignmentId}`, { search: name, limit: 1 });
    const obj = listed?.find((o) => o.name === name);
    const size = Number(obj?.metadata?.size ?? 0);
    if (!obj) return { ok: false, error: "The upload didn't finish. Please attach the file again." };
    const displayName = safeFileName(parsed.data.fileName ?? name.replace(/^[0-9a-f-]{36}-/, ""));
    const check = checkFile({ name: displayName, size }, { allowedTypes: a.allowed_file_types, maxBytes: a.max_file_size });
    if (!check.ok) {
      await admin.storage.from(BUCKET).remove([filePath]);
      return check;
    }
    fileMeta = { file_path: filePath, file_name: displayName, file_size: size };
  }

  const values = {
    text_answer: text,
    file_path: fileMeta?.file_path ?? null,
    file_name: fileMeta?.file_name ?? null,
    file_size: fileMeta?.file_size ?? null,
  };
  const { data: existing } = await supabase
    .from("assignment_submissions")
    .select("id, file_path")
    .eq("assignment_id", assignmentId)
    .eq("student_id", user.id)
    .maybeSingle();

  // DB trigger enforces due date, late policy and resubmission rules.
  const { error } = existing
    ? await supabase.from("assignment_submissions").update(values).eq("id", existing.id)
    : await supabase.from("assignment_submissions").insert({ assignment_id: assignmentId, ...values });
  if (error) return { ok: false, error: friendly(error, "Couldn't submit. Please try again.") };

  // Clean up a replaced file.
  if (existing?.file_path && existing.file_path !== values.file_path) {
    await createAdminClient().storage.from(BUCKET).remove([existing.file_path]);
  }
  revalidatePath(`/student/assignments/${assignmentId}`);
  revalidatePath("/student/assignments");
  return { ok: true };
}

/** Signed read URL for a submission file: the student who owns it, or a grader. */
export async function getSubmissionFileUrlAction(submissionId: string): Promise<Result<{ url: string }>> {
  if (!uuid.safeParse(submissionId).success) return { ok: false, error: "Invalid file." };
  const user = await activeUser();
  if (!user) return { ok: false, error: "Please log in again." };
  const supabase = await createClient();
  // RLS: own submission, instructor of the course, or admin.
  const { data: s } = await supabase
    .from("assignment_submissions")
    .select("file_path, file_name")
    .eq("id", submissionId)
    .maybeSingle();
  if (!s?.file_path) return { ok: false, error: "File not found." };
  const { data, error } = await createAdminClient()
    .storage.from(BUCKET)
    .createSignedUrl(s.file_path, 120, { download: s.file_name ?? true });
  if (error || !data) return { ok: false, error: "Couldn't open the file." };
  return { ok: true, url: data.signedUrl };
}

/* ------------------------------------------------------------------------ */
/* Grading (spec 10: grade-submission)                                       */
/* ------------------------------------------------------------------------ */

const gradeSchema = z.object({
  submissionId: uuid,
  score: z.coerce.number().min(0).max(1000),
  feedback: z.string().max(10_000).optional().default(""),
});

export type GradeState = { status: "idle" | "error" | "success"; message?: string };

export async function gradeSubmissionAction(_prev: GradeState, formData: FormData): Promise<GradeState> {
  const parsed = gradeSchema.safeParse({
    submissionId: formData.get("submissionId"),
    score: formData.get("score"),
    feedback: formData.get("feedback") ?? "",
  });
  if (!parsed.success) return { status: "error", message: "Enter a valid score." };
  const user = await activeUser();
  if (!user) return { status: "error", message: "Please log in again." };

  // The SQL function re-checks instructor/admin rights and the score range.
  const supabase = await createClient();
  const { error } = await supabase.rpc("grade_submission", {
    _submission_id: parsed.data.submissionId,
    _score: parsed.data.score,
    _feedback: parsed.data.feedback,
  });
  if (error) {
    return {
      status: "error",
      message: error.code === "22023" ? error.message : error.code === "42501" ? "You can't grade this submission." : "Couldn't save the grade.",
    };
  }
  revalidatePath("/teacher/submissions");
  revalidatePath(`/teacher/submissions/${parsed.data.submissionId}`);
  return { status: "success", message: "Grade saved and the student has been notified." };
}

/* ------------------------------------------------------------------------ */
/* Quizzes (spec 10: start-quiz-attempt / submit-quiz-attempt)               */
/* ------------------------------------------------------------------------ */

export async function startQuizAction(formData: FormData) {
  const quizId = formData.get("quizId");
  if (typeof quizId !== "string" || !uuid.safeParse(quizId).success) redirect("/student/quizzes");
  const user = await activeUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/student/quizzes/${quizId}`)}`);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_quiz_attempt", { _quiz_id: quizId });
  const attempt = data?.[0];
  if (error || !attempt) {
    const reason = error?.code === "P0001" ? encodeURIComponent(error.message) : "unavailable";
    redirect(`/student/quizzes/${quizId}?error=${reason}`);
  }
  redirect(`/student/quizzes/${quizId}/attempt/${attempt.attempt_id}`);
}

const answersSchema = z.object({ attemptId: uuid, answers: z.record(z.string(), z.array(z.string().max(40)).max(20)) });

async function loadAttemptQuestions(attemptId: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_open_attempt", { _attempt_id: attemptId });
  return { supabase, attempt: data?.[0] ?? null };
}

export async function saveQuizAnswersAction(input: { attemptId: string; answers: Answers }): Promise<Result> {
  const parsed = answersSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid answers." };
  const user = await activeUser();
  if (!user) return { ok: false, error: "Please log in again." };
  const { supabase, attempt } = await loadAttemptQuestions(parsed.data.attemptId);
  if (!attempt || attempt.submitted) return { ok: false, error: "This attempt is closed." };
  const clean = sanitizeAnswers(parseSafeQuestions(attempt.questions), parsed.data.answers);
  const { error } = await supabase.rpc("save_quiz_answers", { _attempt_id: parsed.data.attemptId, _answers: clean });
  return error ? { ok: false, error: "Couldn't save answers." } : { ok: true };
}

export async function submitQuizAction(input: { attemptId: string; quizId: string; answers: Answers }): Promise<Result> {
  const parsed = answersSchema.extend({ quizId: uuid }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid answers." };
  const user = await activeUser();
  if (!user) return { ok: false, error: "Please log in again." };
  const { supabase, attempt } = await loadAttemptQuestions(parsed.data.attemptId);
  if (!attempt || attempt.quiz_id !== parsed.data.quizId) return { ok: false, error: "Attempt not found." };
  if (!attempt.submitted) {
      const clean = sanitizeAnswers(parseSafeQuestions(attempt.questions), parsed.data.answers);
    const { error } = await supabase.rpc("submit_quiz_attempt", { _attempt_id: parsed.data.attemptId, _answers: clean });
    if (error) return { ok: false, error: "Couldn't submit the quiz. Please try again." };
  }
  revalidatePath(`/student/quizzes/${parsed.data.quizId}`);
  revalidatePath("/student/quizzes");
  redirect(`/student/quizzes/${parsed.data.quizId}/review/${parsed.data.attemptId}`);
}

/* ------------------------------------------------------------------------ */
/* Notifications                                                             */
/* ------------------------------------------------------------------------ */

export async function markNotificationsReadAction(ids?: string[]): Promise<Result> {
  const user = await activeUser();
  if (!user) return { ok: false, error: "Please log in again." };
  const supabase = await createClient();
  let q = supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (ids?.length) {
    const valid = ids.filter((i) => uuid.safeParse(i).success).slice(0, 100);
    q = q.in("id", valid);
  }
  const { error } = await q;
  if (error) return { ok: false, error: "Couldn't update notifications." };
  revalidatePath("/", "layout");
  return { ok: true };
}
