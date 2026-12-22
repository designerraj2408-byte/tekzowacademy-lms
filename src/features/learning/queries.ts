import "server-only";

import { createClient } from "@/lib/supabase/server";
import { parseLessonContent } from "./content";
import { computeProgress, groupCurriculum, neighbours, resumeLesson, type CurriculumRow, type ProgressRow } from "./progress";
import { isVideoProvider, parseYouTubeId } from "./video";

/**
 * Everything here runs as the signed-in user (RLS + SECURITY DEFINER access
 * helpers decide what they may see). Callers must already have checked the
 * session via requirePortal().
 */

async function curriculumAndProgress(courseId: string) {
  const supabase = await createClient();
  const { data: rows, error } = await supabase.rpc("get_course_curriculum", { _course_id: courseId });
  if (error) throw new Error(`Failed to load curriculum: ${error.message}`);
  const curriculum = (rows ?? []) as CurriculumRow[];
  const lessonIds = curriculum.map((r) => r.lesson_id);
  let progress: ProgressRow[] = [];
  if (lessonIds.length) {
    const { data, error: pErr } = await supabase
      .from("lesson_progress")
      .select("lesson_id, status, last_position_seconds, watched_seconds, max_position_seconds, video_duration_seconds, updated_at")
      .in("lesson_id", lessonIds);
    if (pErr) throw new Error(`Failed to load progress: ${pErr.message}`);
    progress = data ?? [];
  }
  return { curriculum, progress };
}

export type MyCourse = {
  enrollmentId: string;
  courseId: string;
  slug: string;
  title: string;
  thumbnailPath: string | null;
  categoryName: string;
  expiresAt: string | null;
  progress: { completed: number; total: number; percent: number };
  resume: { lessonId: string; title: string; section: string } | null;
};

export async function getMyCourses(userId: string): Promise<MyCourse[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enrollments")
    .select("id, course_id, expires_at, enrolled_at, courses!inner(slug, title, thumbnail_path, categories!inner(name))")
    .eq("student_id", userId)
    .eq("status", "active")
    .order("enrolled_at", { ascending: false });
  if (error) throw new Error(`Failed to load enrolments: ${error.message}`);

  const now = Date.now();
  const active = (data ?? []).filter((e) => !e.expires_at || new Date(e.expires_at).getTime() > now);

  return Promise.all(
    active.map(async (e) => {
      const { curriculum, progress } = await curriculumAndProgress(e.course_id);
      const resume = resumeLesson(curriculum, progress);
      return {
        enrollmentId: e.id,
        courseId: e.course_id,
        slug: e.courses.slug,
        title: e.courses.title,
        thumbnailPath: e.courses.thumbnail_path,
        categoryName: e.courses.categories.name,
        expiresAt: e.expires_at,
        progress: computeProgress(curriculum, progress),
        resume: resume ? { lessonId: resume.lesson_id, title: resume.lesson_title, section: resume.section_title } : null,
      };
    }),
  );
}

export async function getResumeLessonId(courseId: string): Promise<string | null> {
  const { curriculum, progress } = await curriculumAndProgress(courseId);
  return resumeLesson(curriculum, progress)?.lesson_id ?? null;
}

export async function getPlayerData(courseId: string, lessonId: string) {
  const supabase = await createClient();

  const [{ data: lessonRows, error: lessonErr }, { data: course, error: courseErr }, entitled] = await Promise.all([
    supabase.rpc("get_lesson_content", { _lesson_id: lessonId }),
    supabase.from("courses").select("id, slug, title").eq("id", courseId).maybeSingle(),
    supabase.rpc("has_active_enrollment", { _course_id: courseId }),
  ]);
  if (lessonErr) throw new Error(`Failed to load lesson: ${lessonErr.message}`);
  if (courseErr) throw new Error(`Failed to load course: ${courseErr.message}`);

  const lesson = lessonRows?.[0];
  // No row = not allowed or doesn't exist; also reject a lesson from another course.
  if (!course || !lesson || lesson.course_id !== courseId) return null;

  const { curriculum, progress } = await curriculumAndProgress(courseId);

  const [{ data: note }, { data: bookmark }, { data: resources }] = await Promise.all([
    supabase.from("student_notes").select("note_body, updated_at").eq("lesson_id", lessonId).maybeSingle(),
    supabase.from("bookmarks").select("id").eq("lesson_id", lessonId).maybeSingle(),
    supabase
      .from("lesson_resources")
      .select("id, title, external_url, storage_path, file_size, mime_type, is_downloadable")
      .eq("lesson_id", lessonId)
      .order("sort_order"),
  ]);

  const lessonProgress = progress.find((p) => p.lesson_id === lessonId) ?? null;
  const videoId =
    lesson.lesson_type === "video" && isVideoProvider(lesson.video_provider) && lesson.video_provider === "youtube"
      ? parseYouTubeId(lesson.video_asset_id)
      : null;

  return {
    course,
    isEnrolled: Boolean(entitled.data),
    lesson: {
      id: lesson.lesson_id,
      title: lesson.title,
      type: lesson.lesson_type,
      isPreview: lesson.is_preview,
      durationSeconds: lesson.duration_seconds,
      content: parseLessonContent(lesson.lesson_type, lesson.content_json),
      video: videoId ? { provider: "youtube" as const, id: videoId } : null,
    },
    sections: groupCurriculum(curriculum),
    progress,
    courseProgress: computeProgress(curriculum, progress),
    lessonProgress,
    ...neighbours(curriculum, lessonId),
    note: note?.note_body ?? "",
    noteUpdatedAt: note?.updated_at ?? null,
    bookmarked: Boolean(bookmark),
    resources: (resources ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      kind: r.external_url ? ("link" as const) : ("file" as const),
      externalUrl: r.external_url,
      downloadable: r.is_downloadable,
      fileSize: r.file_size,
      mimeType: r.mime_type,
    })),
  };
}

export type PlayerData = NonNullable<Awaited<ReturnType<typeof getPlayerData>>>;

export async function getMyBookmarks() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookmarks")
    .select("id, created_at, lesson_id, lessons!inner(title, course_sections!inner(course_id, courses!inner(title)))")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(`Failed to load bookmarks: ${error.message}`);
  return (data ?? []).map((b) => ({
    id: b.id,
    lessonId: b.lesson_id,
    lessonTitle: b.lessons.title,
    courseId: b.lessons.course_sections.course_id,
    courseTitle: b.lessons.course_sections.courses.title,
    createdAt: b.created_at,
  }));
}

/** Enrolment state for a course page CTA. */
export async function getEnrollmentState(courseId: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("has_active_enrollment", { _course_id: courseId });
  return { enrolled: Boolean(data) };
}
