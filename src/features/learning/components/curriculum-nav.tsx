import Link from "next/link";
import { CheckCircle2, Circle, FileText, Lock, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CurriculumSection, ProgressRow } from "../progress";

export function CurriculumNav({
  courseId,
  sections,
  progress,
  currentLessonId,
}: {
  courseId: string;
  sections: CurriculumSection[];
  progress: ProgressRow[];
  currentLessonId: string;
}) {
  const done = new Set(progress.filter((p) => p.status === "completed").map((p) => p.lesson_id));

  return (
    <nav aria-label="Course content" className="grid gap-2">
      {sections.map((section, i) => {
        const containsCurrent = section.lessons.some((l) => l.lesson_id === currentLessonId);
        const completed = section.lessons.filter((l) => done.has(l.lesson_id)).length;
        return (
          <details key={section.id} open={containsCurrent} className="group rounded-lg border bg-card">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-3 focus-visible:outline-none">
              <span>
                <span className="block text-xs text-muted-foreground">Module {i + 1}</span>
                <span className="text-sm font-semibold">{section.title}</span>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {completed}/{section.lessons.length}
              </span>
            </summary>
            <ul className="grid gap-0.5 px-2 pb-2">
              {section.lessons.map((lesson) => {
                const current = lesson.lesson_id === currentLessonId;
                const isDone = done.has(lesson.lesson_id);
                const TypeIcon = lesson.lesson_type === "video" ? PlayCircle : FileText;
                const inner = (
                  <>
                    {!lesson.can_access ? (
                      <Lock className="size-4 shrink-0 text-muted-foreground" aria-label="Locked" />
                    ) : isDone ? (
                      <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="Completed" />
                    ) : (
                      <Circle className="size-4 shrink-0 text-muted-foreground" aria-label="Not completed" />
                    )}
                    <span className="flex-1">{lesson.lesson_title}</span>
                    <TypeIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </>
                );
                return (
                  <li key={lesson.lesson_id}>
                    {lesson.can_access ? (
                      <Link
                        href={`/student/learn/${courseId}/${lesson.lesson_id}`}
                        aria-current={current ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-2 rounded-md px-2 py-2 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                          current ? "bg-accent font-medium" : "hover:bg-muted",
                        )}
                      >
                        {inner}
                      </Link>
                    ) : (
                      <span className="flex cursor-not-allowed items-center gap-2 rounded-md px-2 py-2 text-sm text-muted-foreground">
                        {inner}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
    </nav>
  );
}

export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <span className="tabular-nums">{percent}%</span>
      </div>
      <div
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div className="h-full rounded-full bg-brand-cyan transition-[width]" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
