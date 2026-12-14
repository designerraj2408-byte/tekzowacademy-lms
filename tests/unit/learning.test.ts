import { describe, expect, it } from "vitest";
import { parseLessonContent, toParagraphs } from "@/features/learning/content";
import { computeProgress, groupCurriculum, neighbours, resumeLesson, type CurriculumRow } from "@/features/learning/progress";
import { parseYouTubeId } from "@/features/learning/video";

const row = (id: string, section = "s1", extra: Partial<CurriculumRow> = {}): CurriculumRow => ({
  section_id: section,
  section_title: section.toUpperCase(),
  lesson_id: id,
  lesson_title: id,
  lesson_type: "video",
  duration_seconds: 60,
  is_preview: false,
  is_required: true,
  can_access: true,
  ...extra,
});

describe("parseYouTubeId", () => {
  it.each([
    ["dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s", "dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?si=abc", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://m.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ])("parses %s", (input, id) => expect(parseYouTubeId(input)).toBe(id));
  it.each(["", "short", "https://evil.example/watch?v=dQw4w9WgXcQ", "javascript:alert(1)", "dQw4w9WgXcQ<script>"])(
    "rejects %s",
    (input) => expect(parseYouTubeId(input)).toBeNull(),
  );
});

describe("parseLessonContent", () => {
  it("reads article body", () => {
    expect(parseLessonContent("article", { body: "Hello" })).toEqual({ kind: "article", body: "Hello" });
  });
  it("rejects non-https embeds", () => {
    expect(parseLessonContent("embed", { url: "http://x.example" })).toEqual({ kind: "embed", url: null });
  });
  it("tolerates garbage", () => {
    expect(parseLessonContent("article", "nope")).toEqual({ kind: "article", body: "" });
  });
  it("splits paragraphs", () => {
    expect(toParagraphs("a\n\n b \n\n\nc")).toEqual(["a", "b", "c"]);
  });
});

describe("curriculum helpers", () => {
  const rows = [row("l1"), row("l2"), row("l3", "s2", { is_required: false }), row("l4", "s2", { can_access: false })];

  it("groups by section in order", () => {
    expect(groupCurriculum(rows).map((s) => [s.id, s.lessons.length])).toEqual([["s1", 2], ["s2", 2]]);
  });

  it("counts only required lessons", () => {
    const p = computeProgress(rows, [
      { lesson_id: "l1", status: "completed", last_position_seconds: 0, updated_at: "2026-01-01" },
      { lesson_id: "l3", status: "completed", last_position_seconds: 0, updated_at: "2026-01-01" },
    ]);
    expect(p).toEqual({ completed: 1, total: 3, percent: 33 });
  });

  it("prev/next skip locked lessons", () => {
    expect(neighbours(rows, "l3").next).toBeNull();
    expect(neighbours(rows, "l2").prev?.lesson_id).toBe("l1");
  });

  it("resumes the latest in-progress lesson, else first unfinished", () => {
    expect(
      resumeLesson(rows, [
        { lesson_id: "l1", status: "in_progress", last_position_seconds: 5, updated_at: "2026-01-01" },
        { lesson_id: "l2", status: "in_progress", last_position_seconds: 5, updated_at: "2026-02-01" },
      ])?.lesson_id,
    ).toBe("l2");
    expect(
      resumeLesson(rows, [{ lesson_id: "l1", status: "completed", last_position_seconds: 0, updated_at: "x" }])?.lesson_id,
    ).toBe("l2");
    expect(resumeLesson([], [])).toBeNull();
  });
});
