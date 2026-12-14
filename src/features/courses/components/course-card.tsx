import Image from "next/image";
import Link from "next/link";
import { BookOpen, Clock, GraduationCap } from "lucide-react";
import { publicStorageUrl } from "@/lib/storage";
import { FORMAT_LABEL, LEVEL_LABEL } from "../constants";
import type { CatalogCourse } from "../queries";
import { PriceTag } from "./price-tag";

export function formatDuration(minutes: number | null | undefined) {
  if (!minutes) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function CourseThumbnail({
  path,
  title,
  categoryName,
  priority = false,
  sizes,
}: {
  path: string | null;
  title: string;
  categoryName: string;
  priority?: boolean;
  sizes: string;
}) {
  const url = publicStorageUrl("course-thumbnails", path);
  return (
    <div className="relative aspect-[16/9] overflow-hidden bg-brand-navy">
      {url ? (
        <Image src={url} alt="" fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <div className="flex h-full items-end bg-[radial-gradient(circle_at_80%_20%,rgba(26,199,251,0.35),transparent_55%)] p-4">
          <GraduationCap className="size-8 text-brand-cyan" aria-hidden="true" />
          <span className="sr-only">{title}</span>
        </div>
      )}
      <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-brand-navy">
        {categoryName}
      </span>
    </div>
  );
}

export function CourseCard({ course, priority = false }: { course: CatalogCourse; priority?: boolean }) {
  const duration = formatDuration(course.duration_minutes);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow hover:shadow-md">
      <CourseThumbnail
        path={course.thumbnail_path}
        title={course.title}
        categoryName={course.category_name}
        priority={priority}
        sizes="(min-width: 1280px) 384px, (min-width: 640px) 50vw, 100vw"
      />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap gap-1.5 text-xs font-medium">
          <span className="rounded-md bg-accent px-2 py-0.5 text-brand-navy">{LEVEL_LABEL[course.level]}</span>
          <span className="rounded-md bg-secondary px-2 py-0.5 text-secondary-foreground">
            {FORMAT_LABEL[course.format]}
          </span>
        </div>
        <h3 className="mt-3 text-base leading-snug font-semibold">
          <Link
            href={`/courses/${course.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-none group-has-[a:focus-visible]:ring-3"
          >
            {course.title}
          </Link>
        </h3>
        {course.instructors.length ? (
          <p className="mt-1 text-sm text-muted-foreground">{course.instructors.join(", ")}</p>
        ) : null}
        {course.short_description ? (
          <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{course.short_description}</p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {duration ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden="true" />
              {duration}
            </span>
          ) : null}
          {course.lesson_count > 0 ? (
            <span className="inline-flex items-center gap-1">
              <BookOpen className="size-3.5" aria-hidden="true" />
              {course.lesson_count} {course.lesson_count === 1 ? "lesson" : "lessons"}
            </span>
          ) : null}
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 border-t pt-4">
          <PriceTag priceMinor={course.price_minor} saleMinor={course.sale_price_minor} currency={course.currency} />
          <span className="text-sm font-medium text-brand-blue-deep group-hover:underline">Enroll now</span>
        </div>
      </div>
    </article>
  );
}
