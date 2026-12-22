export type CurriculumRow = {
  section_id: string;
  section_title: string;
  lesson_id: string;
  lesson_title: string;
  lesson_type: string;
  duration_seconds: number | null;
  is_preview: boolean;
  is_required: boolean;
  can_access: boolean;
};

export type ProgressRow = {
  lesson_id: string;
  status: "in_progress" | "completed";
  last_position_seconds: number;
  watched_seconds?: number;
  max_position_seconds?: number;
  video_duration_seconds?: number | null;
  updated_at: string;
};

export type CurriculumSection = {
  id: string;
  title: string;
  lessons: CurriculumRow[];
};

/** Group ordered RPC rows into sections, keeping order. */
export function groupCurriculum(rows: CurriculumRow[]): CurriculumSection[] {
  const sections: CurriculumSection[] = [];
  for (const row of rows) {
    let section = sections.at(-1);
    if (!section || section.id !== row.section_id) {
      section = { id: row.section_id, title: row.section_title, lessons: [] };
      sections.push(section);
    }
    section.lessons.push(row);
  }
  return sections;
}

export type CourseProgress = { completed: number; total: number; percent: number };

/**
 * Course progress = completed required lessons / required lessons (spec 8.2).
 * Optional lessons don't count. A course with no required lessons is 0%.
 */
export function computeProgress(rows: CurriculumRow[], progress: ProgressRow[]): CourseProgress {
  const done = new Set(progress.filter((p) => p.status === "completed").map((p) => p.lesson_id));
  const required = rows.filter((r) => r.is_required);
  const completed = required.filter((r) => done.has(r.lesson_id)).length;
  const total = required.length;
  return { completed, total, percent: total ? Math.round((completed / total) * 100) : 0 };
}

export function neighbours(rows: CurriculumRow[], lessonId: string) {
  const accessible = rows.filter((r) => r.can_access);
  const i = accessible.findIndex((r) => r.lesson_id === lessonId);
  return {
    prev: i > 0 ? accessible[i - 1] : null,
    next: i >= 0 && i < accessible.length - 1 ? accessible[i + 1] : null,
  };
}

/**
 * Where "Continue" should go: the most recently touched unfinished lesson,
 * else the first accessible lesson not completed, else the first lesson.
 */
export function resumeLesson(rows: CurriculumRow[], progress: ProgressRow[]): CurriculumRow | null {
  const accessible = rows.filter((r) => r.can_access);
  if (accessible.length === 0) return null;
  const byId = new Map(progress.map((p) => [p.lesson_id, p]));
  const inProgress = progress
    .filter((p) => p.status === "in_progress" && accessible.some((r) => r.lesson_id === p.lesson_id))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];
  if (inProgress) return accessible.find((r) => r.lesson_id === inProgress.lesson_id) ?? null;
  return accessible.find((r) => byId.get(r.lesson_id)?.status !== "completed") ?? accessible[0];
}
