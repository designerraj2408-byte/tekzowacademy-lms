import Link from "next/link";
import { PlayCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CourseThumbnail } from "@/features/courses/components/course-card";
import { cn } from "@/lib/utils";
import type { MyCourse } from "../queries";
import { ProgressBar } from "./curriculum-nav";

export function MyCourseCard({ course }: { course: MyCourse }) {
  const started = course.progress.completed > 0;
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs">
      <CourseThumbnail
        path={course.thumbnailPath}
        title={course.title}
        categoryName={course.categoryName}
        sizes="(min-width: 1280px) 384px, (min-width: 640px) 50vw, 100vw"
      />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="font-semibold">{course.title}</h3>
        {course.resume ? (
          <p className="text-sm text-muted-foreground">
            <span className="sr-only">Next: </span>
            {course.resume.section} · {course.resume.title}
          </p>
        ) : null}
        <ProgressBar percent={course.progress.percent} label="Progress" />
        {course.expiresAt ? (
          <p className="text-xs text-muted-foreground">Access until {new Date(course.expiresAt).toLocaleDateString()}</p>
        ) : null}
        <Link
          href={`/student/learn/${course.courseId}`}
          className={cn(buttonVariants(), "mt-auto h-10 w-full")}
        >
          <PlayCircle aria-hidden="true" />
          {started ? "Continue" : "Start course"}
        </Link>
      </div>
    </article>
  );
}
