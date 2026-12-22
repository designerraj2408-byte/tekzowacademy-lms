import Link from "next/link";
import { CheckCircle2, ChevronDown, Circle, FileText, Lock, PlayCircle } from "lucide-react";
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
    <nav aria-label="Course content" className="divide-y">
      {sections.map((section, i) => {
        const containsCurrent = section.lessons.some((l) => l.lesson_id === currentLessonId);
        const completed = section.lessons.filter((l) => done.has(l.lesson_id)).length;
        return (
          <details key={section.id} open={containsCurrent || undefined} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 transition-colors select-none hover:bg-muted/40 focus-visible:bg-muted/60 focus-visible:outline-none">
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">Module {i + 1}</span>
                <span className="mt-0.5 block text-sm font-semibold text-foreground">{section.title}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground tabular-nums">
                {completed}/{section.lessons.length}
                <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
              </span>
            </summary>
            <ul className="grid gap-0.5 px-2 pb-3">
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
                    <span className="min-w-0 flex-1 leading-snug">{lesson.lesson_title}</span>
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
                          "relative flex items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
                          current ? "bg-accent font-medium text-brand-navy before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-brand-cyan" : "text-foreground/85 hover:bg-muted/60",
                        )}
                      >
                        {inner}
                      </Link>
                    ) : (
                      <span className="flex cursor-not-allowed items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-sm text-muted-foreground">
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
        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div className={cn("h-full rounded-full transition-[width] duration-700", percent >= 100 ? "bg-success" : "bg-brand-blue-deep")} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
