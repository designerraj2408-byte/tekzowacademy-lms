import "server-only";

import { createClient } from "@/lib/supabase/server";
import { parseReviewQuestions, parseSafeQuestions } from "./quiz";

/** All reads run as the signed-in user; RLS decides visibility. */

export async function listMyAssignments(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assignments")
    .select("id, title, due_at, max_score, allow_late, course_id, courses!inner(title)")
    .eq("is_published", true)
    .order("due_at", { ascending: true, nullsFirst: false });
  if (error) throw new Error(`Failed to load assignments: ${error.message}`);
  const ids = (data ?? []).map((a) => a.id);
  const { data: subs, error: subErr } = ids.length
    ? await supabase
        .from("assignment_submissions")
        .select("assignment_id, status, score, submitted_at, is_late")
        .eq("student_id", userId)
        .in("assignment_id", ids)
    : { data: [], error: null };
  if (subErr) throw new Error(`Failed to load submissions: ${subErr.message}`);
  const byAssignment = new Map((subs ?? []).map((s) => [s.assignment_id, s]));
  return (data ?? []).map((a) => ({
    id: a.id,
    title: a.title,
    courseTitle: a.courses.title,
    dueAt: a.due_at,
    maxScore: a.max_score,
    allowLate: a.allow_late,
    submission: byAssignment.get(a.id) ?? null,
  }));
}

export async function getAssignmentForStudent(assignmentId: string, userId: string) {
  const supabase = await createClient();
  const { data: assignment, error } = await supabase
    .from("assignments")
    .select(
      "id, title, instructions, due_at, allow_late, max_score, allowed_file_types, max_file_size, allow_text, allow_resubmission, course_id, lesson_id, courses!inner(title)",
    )
    .eq("id", assignmentId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load assignment: ${error.message}`);
  if (!assignment) return null;
  const { data: submission } = await supabase
    .from("assignment_submissions")
    .select("id, text_answer, file_name, file_size, file_path, status, is_late, submission_count, score, feedback, submitted_at, graded_at")
    .eq("assignment_id", assignmentId)
    .eq("student_id", userId)
    .maybeSingle();
  return { assignment, submission };
}

export async function listMyQuizzes(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quizzes")
    .select("id, title, pass_percentage, max_attempts, time_limit_seconds, courses!inner(title)")
    .eq("is_published", true)
    .order("created_at");
  if (error) throw new Error(`Failed to load quizzes: ${error.message}`);
  const ids = (data ?? []).map((q) => q.id);
  const { data: attempts } = ids.length
    ? await supabase
        .from("quiz_attempts")
        .select("quiz_id, percentage, passed, submitted_at")
        .eq("student_id", userId)
        .in("quiz_id", ids)
    : { data: [] };
  return (data ?? []).map((q) => {
    const mine = (attempts ?? []).filter((a) => a.quiz_id === q.id && a.submitted_at);
    const best = mine.reduce<number | null>((m, a) => (a.percentage !== null && (m === null || a.percentage > m) ? a.percentage : m), null);
    return {
      id: q.id,
      title: q.title,
      courseTitle: q.courses.title,
      passPercentage: q.pass_percentage,
      maxAttempts: q.max_attempts,
      timeLimitSeconds: q.time_limit_seconds,
      attemptsUsed: mine.length,
      bestPercentage: best,
      passed: mine.some((a) => a.passed),
    };
  });
}

export async function getQuizOverview(quizId: string, userId: string) {
  const supabase = await createClient();
  const { data: quiz, error } = await supabase
    .from("quizzes")
    .select("id, title, instructions, pass_percentage, max_attempts, time_limit_seconds, course_id, courses!inner(title)")
    .eq("id", quizId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load quiz: ${error.message}`);
  if (!quiz) return null;
  const { data: attempts } = await supabase
    .from("quiz_attempts")
    .select("id, attempt_number, score, max_score, percentage, passed, started_at, expires_at, submitted_at")
    .eq("quiz_id", quizId)
    .eq("student_id", userId)
    .order("attempt_number", { ascending: false });
  return { quiz, attempts: attempts ?? [] };
}

export async function getOpenAttempt(attemptId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_open_attempt", { _attempt_id: attemptId });
  if (error) throw new Error(`Failed to load attempt: ${error.message}`);
  const row = data?.[0];
  if (!row) return null;
  return { ...row, questions: parseSafeQuestions(row.questions) };
}

export async function getAttemptReview(attemptId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_attempt_review", { _attempt_id: attemptId });
  if (error) throw new Error(`Failed to load results: ${error.message}`);
  const row = data?.[0];
  if (!row) return null;
  return { ...row, questions: parseReviewQuestions(row.questions), answers: (row.answers ?? {}) as Record<string, string[]> };
}

/** Assignments and quizzes attached to a lesson (player "Assignments" tab). */
export async function getLessonAssessments(lessonId: string) {
  const supabase = await createClient();
  const [a, q] = await Promise.all([
    supabase.from("assignments").select("id, title, due_at").eq("lesson_id", lessonId).eq("is_published", true),
    supabase.from("quizzes").select("id, title").eq("lesson_id", lessonId).eq("is_published", true),
  ]);
  return { assignments: a.data ?? [], quizzes: q.data ?? [] };
}

/* ------------------------------------------------------------------------ */
/* Teacher / admin                                                           */
/* ------------------------------------------------------------------------ */

export async function listSubmissionsForGrading(filter: "pending" | "graded" | "all") {
  const supabase = await createClient();
  let query = supabase
    .from("assignment_submissions")
    .select(
      "id, status, score, is_late, submitted_at, graded_at, student_id, profiles!assignment_submissions_student_id_fkey(full_name), assignments!inner(id, title, max_score, courses!inner(title))",
    )
    .order("submitted_at", { ascending: filter === "pending" })
    .limit(200);
  if (filter === "pending") query = query.eq("status", "submitted");
  if (filter === "graded") query = query.eq("status", "graded");
  const { data, error } = await query;
  if (error) throw new Error(`Failed to load submissions: ${error.message}`);
  return (data ?? []).map((s) => ({
    id: s.id,
    status: s.status,
    score: s.score,
    isLate: s.is_late,
    submittedAt: s.submitted_at,
    studentName: s.profiles?.full_name || "Student",
    assignmentTitle: s.assignments.title,
    maxScore: s.assignments.max_score,
    courseTitle: s.assignments.courses.title,
  }));
}

export async function getSubmissionForGrading(submissionId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assignment_submissions")
    .select(
      "id, text_answer, file_name, file_size, file_path, status, is_late, submission_count, score, feedback, submitted_at, graded_at, profiles!assignment_submissions_student_id_fkey(full_name), assignments!inner(id, title, instructions, max_score, due_at, course_id, courses!inner(title))",
    )
    .eq("id", submissionId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load submission: ${error.message}`);
  return data;
}

/* ------------------------------------------------------------------------ */
/* Notifications                                                             */
/* ------------------------------------------------------------------------ */

export async function getMyNotifications(limit = 10) {
  const supabase = await createClient();
  const [{ data }, { count }] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, type, title, body, action_url, read_at, created_at")
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
  ]);
  return { items: data ?? [], unread: count ?? 0 };
}
