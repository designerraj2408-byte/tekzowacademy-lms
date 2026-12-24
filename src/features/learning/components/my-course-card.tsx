import Link from "next/link";
import { ArrowRight, CheckCircle2, PlayCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CourseThumbnail } from "@/features/courses/components/course-card";
import { cn } from "@/lib/utils";
import type { MyCourse } from "../queries";

export function MyCourseCard({ course }: { course: MyCourse }) {
  const { percent, completed, total } = course.progress;
  const started = completed > 0;
  const done = total > 0 && percent >= 100;
  return (
    <article className="group surface hover-lift flex flex-col p-3">
      <div className="relative">
        <CourseThumbnail path={course.thumbnailPath} title={course.title} category={course.categoryName} sizes="(min-width: 1280px) 384px, (min-width: 640px) 50vw, 100vw" className="rounded-xl" />
        <span className={cn("absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-xs font-semibold", done ? "bg-[#d9f5e8] text-[#0f7a55]" : started ? "bg-[#dcecff] text-brand-blue-deep" : "bg-white text-brand-navy-deep")}>
          {done ? "Completed" : started ? "In Progress" : "Not Started"}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-2 pt-4 pb-2">
        <h3 className="line-clamp-2 font-bold text-brand-navy-deep">{course.title}</h3>
        <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{course.resume && !done ? `Up next: ${course.resume.title}` : course.categoryName}</p>
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs"><span className="font-semibold text-brand-navy-deep">{percent}% complete</span><span className="text-muted-foreground">{completed} / {total} lessons</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${course.title} progress`}>
            <div className={cn("animate-grow h-full rounded-full", done ? "bg-success" : "bg-brand-gradient")} style={{ width: `${percent}%` }} />
          </div>
        </div>
        {course.expiresAt ? <p className="mt-3 text-xs text-muted-foreground">Access until {new Date(course.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p> : null}
        <div className="mt-auto pt-4">
          <Link href={`/student/learn/${course.courseId}`} className={cn(buttonVariants({ variant: done ? "outline" : "default", size: "lg" }), "w-full")}>
            {done ? <CheckCircle2 aria-hidden="true" /> : <PlayCircle aria-hidden="true" />}
            {done ? "Review course" : started ? "Continue learning" : "Start course"}
          </Link>
        </div>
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
        <CourseThumbnail path={course.thumbnailPath} title={course.title} category={course.categoryName} sizes="144px" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{course.title}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{course.resume ? `Up next: ${course.resume.title}` : course.categoryName}</p>
        <div className="mt-2.5 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="animate-grow h-full rounded-full bg-gradient-to-r from-brand-blue-deep to-brand-cyan" style={{ width: `${course.progress.percent}%` }} />
          </div>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">{course.progress.percent}%</span>
        </div>
      </div>
      <ArrowRight className="hidden size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block" aria-hidden="true" />
    </Link>
  );
}

function courseState(percent: number, completed: number) {
  if (percent >= 100) return { label: "Completed", cls: "bg-success text-white" };
  if (completed > 0) return { label: "In progress", cls: "bg-white text-brand-navy" };
  return { label: "Not started", cls: "bg-brand-navy text-white" };
}

/** Big "continue learning" feature card for the dashboard. */
export function FeaturedCourse({ course }: { course: MyCourse }) {
  const { percent, completed, total } = course.progress;
  const href = `/student/learn/${course.courseId}${course.resume ? `/${course.resume.lessonId}` : ""}`;
  return (
    <div className="grid gap-5 sm:grid-cols-[minmax(0,15rem)_1fr] sm:items-center">
      <Link href={href} className="group relative block overflow-hidden rounded-xl focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none">
        <CourseThumbnail path={course.thumbnailPath} title={course.title} category={course.categoryName} sizes="240px" />
        <span className="absolute top-3 left-3 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-brand-navy shadow-card">{percent}% complete</span>
        <span className="absolute inset-0 grid place-items-center bg-brand-navy/20 transition-colors group-hover:bg-brand-navy/35">
          <span className="grid size-12 place-items-center rounded-full border-2 border-white/90 bg-brand-navy/60 text-white backdrop-blur transition-transform duration-300 group-hover:scale-110">
            <PlayCircle className="size-6" aria-hidden="true" />
          </span>
        </span>
      </Link>
      <div className="min-w-0">
        <h3 className="text-lg font-bold text-brand-navy">{course.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
          {course.resume ? <>Up next: <span className="font-medium text-foreground">{course.resume.title}</span></> : course.categoryName}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          {completed} of {total} lessons · {course.categoryName}
        </p>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${course.title} progress`}>
            <div className="animate-grow h-full rounded-full bg-gradient-to-r from-brand-blue-deep to-brand-cyan" style={{ width: `${percent}%` }} />
          </div>
          <span className="text-sm font-bold text-brand-navy tabular-nums">{percent}%</span>
        </div>
        <Link href={href} className={cn(buttonVariants({ variant: "brand" }), "shine mt-4")}>
          {completed > 0 ? "Continue learning" : "Start course"} <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

/** Small course tile with status badge, for the dashboard grid. */
export function MyCourseTile({ course }: { course: MyCourse }) {
  const { percent, completed } = course.progress;
  const state = courseState(percent, completed);
  return (
    <article className="group surface hover-lift flex flex-col overflow-hidden">
      <div className="relative">
        <CourseThumbnail path={course.thumbnailPath} title={course.title} category={course.categoryName} sizes="(min-width: 1280px) 260px, 50vw" />
        <span className={cn("absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-card", state.cls)}>{state.label}</span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="line-clamp-2 text-sm font-semibold text-foreground">{course.title}</h3>
        <div className="mt-auto flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className={cn("animate-grow h-full rounded-full", percent >= 100 ? "bg-success" : "bg-gradient-to-r from-brand-blue-deep to-brand-cyan")} style={{ width: `${percent}%` }} />
          </div>
          <span className="text-xs font-semibold text-foreground tabular-nums">{percent}%</span>
        </div>
        <Link href={`/student/learn/${course.courseId}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full")}>
          {percent >= 100 ? "Review course" : completed > 0 ? "Continue course" : "Start course"} <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
