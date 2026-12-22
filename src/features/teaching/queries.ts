import "server-only";

import { createClient } from "@/lib/supabase/server";

/** Reads run as the signed-in teacher; RLS limits rows to courses they instruct. */

export async function listTeachingCourses(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_instructors")
    .select(
      "course_id, courses!inner(id, title, slug, status, visibility, thumbnail_path, updated_at, published_at, categories(name), course_sections(id, lessons(id)))",
    )
    .eq("instructor_id", userId);
  if (error) throw new Error(`Failed to load courses: ${error.message}`);
  const ids = (data ?? []).map((r) => r.course_id);
  const { data: enrol } = ids.length
    ? await supabase.from("enrollments").select("course_id").in("course_id", ids).eq("status", "active")
    : { data: [] };
  const students = new Map<string, number>();
  for (const e of enrol ?? []) students.set(e.course_id, (students.get(e.course_id) ?? 0) + 1);
  return (data ?? [])
    .map((r) => ({
      id: r.courses.id,
      title: r.courses.title,
      slug: r.courses.slug,
      status: r.courses.status,
      visibility: r.courses.visibility,
      thumbnailPath: r.courses.thumbnail_path,
      updatedAt: r.courses.updated_at,
      categoryName: r.courses.categories?.name ?? null,
      lessonCount: r.courses.course_sections.reduce((n, s) => n + s.lessons.length, 0),
      studentCount: students.get(r.courses.id) ?? 0,
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export type TeachingCourse = NonNullable<Awaited<ReturnType<typeof getCourseForEditing>>>;

export async function getCourseForEditing(courseId: string) {
  const supabase = await createClient();
  const { data: course, error } = await supabase
    .from("courses")
    .select(
      "id, title, slug, status, visibility, category_id, level, format, language, short_description, description, outcomes, prerequisites, duration_minutes, thumbnail_path, published_at, updated_at",
    )
    .eq("id", courseId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load course: ${error.message}`);
  if (!course) return null;
  // Teachers only see courses they instruct (RLS); admins see all.
  const { data: isInstructor } = await supabase.rpc("is_course_instructor", { _course_id: courseId });
  return { ...course, isInstructor: Boolean(isInstructor) };
}

export async function getCurriculumForEditing(courseId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_sections")
    .select("id, title, sort_order, is_published, lessons(id, title, lesson_type, status, is_preview, is_required, sort_order, duration_seconds)")
    .eq("course_id", courseId)
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(`Failed to load curriculum: ${error.message}`);
  return (data ?? []).map((s) => ({ ...s, lessons: [...s.lessons].sort((a, b) => a.sort_order - b.sort_order) }));
}

export async function getLessonForEditing(courseId: string, lessonId: string) {
  const supabase = await createClient();
  const [{ data: outline }, { data: content }, { data: resources }] = await Promise.all([
    supabase
      .from("lessons")
      .select("id, section_id, title, lesson_type, status, is_preview, is_required, duration_seconds, course_sections!inner(course_id, title)")
      .eq("id", lessonId)
      .maybeSingle(),
    supabase.rpc("get_lesson_content", { _lesson_id: lessonId }),
    supabase
      .from("lesson_resources")
      .select("id, title, storage_path, external_url, file_size, is_downloadable")
      .eq("lesson_id", lessonId)
      .order("sort_order")
      .order("created_at"),
  ]);
  if (!outline || outline.course_sections.course_id !== courseId) return null;
  const c = content?.[0];
  return {
    ...outline,
    sectionTitle: outline.course_sections.title,
    contentJson: (c?.content_json ?? {}) as Record<string, unknown>,
    videoProvider: c?.video_provider ?? null,
    videoAssetId: c?.video_asset_id ?? null,
    resources: resources ?? [],
  };
}

export async function getPricingForEditing(courseId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("course_pricing")
    .select("id, price_minor, sale_price_minor, currency, access_type, validity_days")
    .eq("course_id", courseId)
    .eq("is_active", true)
    .maybeSingle();
  return data;
}

export async function getReadiness(courseId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("course_readiness", { _course_id: courseId });
  if (error) return null;
  return data ?? [];
}

export async function listCourseLessonsForSelect(courseId: string) {
  const sections = await getCurriculumForEditing(courseId);
  return sections.flatMap((s) => s.lessons.map((l) => ({ id: l.id, label: `${s.title} › ${l.title}` })));
}

export async function listCourseAssessments(courseId: string) {
  const supabase = await createClient();
  const [a, q] = await Promise.all([
    supabase
      .from("assignments")
      .select("id, title, due_at, is_published, max_score, assignment_submissions(id, status)")
      .eq("course_id", courseId)
      .order("created_at"),
    supabase
      .from("quizzes")
      .select("id, title, is_published, pass_percentage, quiz_questions(id)")
      .eq("course_id", courseId)
      .order("created_at"),
  ]);
  return {
    assignments: (a.data ?? []).map((x) => ({
      id: x.id,
      title: x.title,
      dueAt: x.due_at,
      published: x.is_published,
      maxScore: x.max_score,
      submissions: x.assignment_submissions.length,
      toGrade: x.assignment_submissions.filter((s) => s.status === "submitted").length,
    })),
    quizzes: (q.data ?? []).map((x) => ({
      id: x.id,
      title: x.title,
      published: x.is_published,
      passPercentage: x.pass_percentage,
      questions: x.quiz_questions.length,
    })),
  };
}

export async function getAssignmentForEditing(courseId: string, assignmentId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("assignments").select("*").eq("id", assignmentId).eq("course_id", courseId).maybeSingle();
  return data;
}

export async function getQuizForEditing(courseId: string, quizId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("quizzes")
    .select("*, quiz_questions(id, question_type, prompt, options_json, correct_answer_json, explanation, points, sort_order)")
    .eq("id", quizId)
    .eq("course_id", courseId)
    .maybeSingle();
  if (!data) return null;
  return { ...data, quiz_questions: [...data.quiz_questions].sort((a, b) => a.sort_order - b.sort_order) };
}

export async function getRoster(courseId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_course_roster", { _course_id: courseId });
  if (error) throw new Error(`Failed to load students: ${error.message}`);
  return data ?? [];
}

export async function getTeacherStats() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_teacher_stats");
  return data?.[0] ?? null;
}

export async function listTeacherLiveClasses(userId: string) {
  const supabase = await createClient();
  const { data: mine } = await supabase.from("course_instructors").select("course_id").eq("instructor_id", userId);
  const ids = (mine ?? []).map((m) => m.course_id);
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from("live_classes")
    .select("id, title, starts_at, ends_at, timezone, status, meeting_url, meeting_provider, course_id, courses!inner(title)")
    .in("course_id", ids)
    .order("starts_at", { ascending: true });
  if (error) throw new Error(`Failed to load live classes: ${error.message}`);
  return data ?? [];
}

export async function getLiveClassForEditing(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("live_classes").select("*").eq("id", id).maybeSingle();
  return data;
}

/** Student view: classes of courses with an active enrolment (RLS). */
export async function listStudentLiveClasses() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("live_classes")
    .select("id, title, description, starts_at, ends_at, timezone, status, meeting_provider, recording_url, course_id, instructor_id, courses!inner(title)")
    .order("starts_at", { ascending: true })
    .limit(200);
  if (error) throw new Error(`Failed to load live classes: ${error.message}`);
  const rows = data ?? [];
  // Instructor names come from the public instructor list (profiles are private).
  const courseIds = [...new Set(rows.map((r) => r.course_id))];
  const names = new Map<string, string>();
  if (courseIds.length) {
    const { data: inst } = await supabase.rpc("get_course_instructors", { _course_ids: courseIds });
    for (const i of inst ?? []) names.set(i.instructor_id, i.full_name);
  }
  const { data: att } = await supabase.from("live_class_attendance").select("live_class_id");
  const attended = new Set((att ?? []).map((a) => a.live_class_id));
  return rows.map((r) => ({ ...r, instructorName: names.get(r.instructor_id) ?? null, attended: attended.has(r.id) }));
}

/** Admin review queue. */
export async function listCoursesInReview() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, title, slug, short_description, updated_at, categories(name), course_instructors(profiles(full_name))")
    .eq("status", "in_review")
    .order("updated_at");
  if (error) throw new Error(`Failed to load review queue: ${error.message}`);
  return data ?? [];
}
