import Link from "next/link";
import { ArrowRight, CheckCircle2, PlayCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CourseThumbnail } from "@/features/courses/components/course-card";
import { cn } from "@/lib/utils";
import type { MyCourse } from "../queries";
import { ProgressBar } from "./curriculum-nav";

export function MyCourseCard({ course }: { course: MyCourse }) {
  const started = course.progress.completed > 0;
  const done = course.progress.percent >= 100;
  return (
    <article className="group surface flex flex-col overflow-hidden transition-shadow hover:shadow-raised">
      <CourseThumbnail
        path={course.thumbnailPath}
        title={course.title}
        categoryName={course.categoryName}
        sizes="(min-width: 1280px) 384px, (min-width: 640px) 50vw, 100vw"
      />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="line-clamp-2 font-semibold text-foreground">{course.title}</h3>
        {course.resume && !done ? (
          <p className="line-clamp-1 text-sm text-muted-foreground">
            <span className="font-medium text-foreground/80">Up next:</span> {course.resume.title}
          </p>
        ) : null}
        <ProgressBar percent={course.progress.percent} label={`${course.progress.completed} of ${course.progress.total} lessons`} />
        {course.expiresAt ? (
          <p className="text-xs text-muted-foreground">Access until {new Date(course.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
        ) : null}
        <Link href={`/student/learn/${course.courseId}`} className={cn(buttonVariants({ variant: done ? "outline" : "default" }), "mt-auto w-full")}>
          {done ? <CheckCircle2 aria-hidden="true" /> : <PlayCircle aria-hidden="true" />}
          {done ? "Review course" : started ? "Continue" : "Start course"}
        </Link>
      </div>
    </article>
  );
}

/** Compact row used on the dashboard "Continue learning" list. */
export function MyCourseRow({ course }: { course: MyCourse }) {
  return (
    <Link
      href={`/student/learn/${course.courseId}`}
      className="group flex items-center gap-4 rounded-xl p-3 transition-colors hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <div className="w-28 shrink-0 overflow-hidden rounded-lg sm:w-36">
        <CourseThumbnail path={course.thumbnailPath} title={course.title} sizes="144px" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{course.title}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{course.resume ? `Up next: ${course.resume.title}` : course.categoryName}</p>
        <div className="mt-2.5 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-brand-blue-deep" style={{ width: `${course.progress.percent}%` }} />
          </div>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">{course.progress.percent}%</span>
        </div>
      </div>
      <ArrowRight className="hidden size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block" aria-hidden="true" />
    </Link>
  );
}
