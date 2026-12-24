import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Layers, MonitorPlay, Star } from "lucide-react";
import { publicStorageUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";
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

const LEVEL_TONE: Record<string, string> = {
  beginner: "bg-success/10 text-success",
  intermediate: "bg-accent text-brand-blue-deep",
  professional: "bg-brand-navy/[0.08] text-brand-navy",
};

export function LevelBadge({ level, className }: { level: CatalogCourse["level"]; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 w-fit items-center self-start rounded-full px-2.5 text-xs font-medium", LEVEL_TONE[level] ?? "bg-muted text-muted-foreground", className)}>
      {LEVEL_LABEL[level]}
    </span>
  );
}

/** Category artwork used when a course has no uploaded thumbnail. */
const CATEGORY_ART: [RegExp, string][] = [
  [/game/i, "game-dev"],
  [/\bai\b|artificial|machine learning/i, "robotics"],
  [/full.?stack|web|develop|programm|coding/i, "full-stack"],
  [/business|management|entrepreneur/i, "business"],
  [/marketing|social/i, "digital-marketing"],
  [/cloud|devops|aws/i, "cloud"],
  [/robot|iot|electronic/i, "robotics"],
  [/personality|soft skill|communication|english|spoken/i, "personality"],
  [/graphic/i, "graphic-design"],
  [/\bui\b|\bux\b|product design/i, "uiux"],
  [/3d|blender|maya/i, "3d-design"],
  [/vfx|video|film|animation/i, "vfx"],
  [/hack|cyber|security/i, "ethical-hacking"],
];

export function categoryArt(category?: string | null): string {
  const hit = category ? CATEGORY_ART.find(([re]) => re.test(category)) : undefined;
  return `/brand/thumbnails/${hit?.[1] ?? "full-stack"}.webp`;
}

export function CourseThumbnail({
  path,
  title,
  categoryName,
  category,
  priority = false,
  sizes,
  className,
}: {
  path: string | null;
  title: string;
  /** Shown as a badge on the image. */
  categoryName?: string;
  /** Picks the fallback artwork when there's no uploaded thumbnail. */
  category?: string | null;
  priority?: boolean;
  sizes: string;
  className?: string;
}) {
  const url = publicStorageUrl("course-thumbnails", path) ?? categoryArt(category ?? categoryName);
  return (
    <div className={cn("relative aspect-[16/9] overflow-hidden bg-brand-navy", className)}>
      <Image src={url} alt="" fill sizes={sizes} priority={priority} className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
      <span className="sr-only">{title}</span>
      {categoryName ? (
        <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-brand-navy shadow-card backdrop-blur">
          {categoryName}
        </span>
      ) : null}
    </div>
  );
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}

function Meta({ course }: { course: CatalogCourse }) {
  const duration = formatDuration(course.duration_minutes);
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {duration ? (
        <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" aria-hidden="true" />{duration}</span>
      ) : null}
      {course.module_count > 0 ? (
        <span className="inline-flex items-center gap-1.5">
          <Layers className="size-3.5" aria-hidden="true" />
          {course.module_count} {course.module_count === 1 ? "module" : "modules"}
        </span>
      ) : null}
      {course.lesson_count > 0 ? (
        <span className="inline-flex items-center gap-1.5">
          <BookOpen className="size-3.5" aria-hidden="true" />
          {course.lesson_count} {course.lesson_count === 1 ? "lesson" : "lessons"}
        </span>
      ) : null}
      <span className="inline-flex items-center gap-1.5"><MonitorPlay className="size-3.5" aria-hidden="true" />{FORMAT_LABEL[course.format]}</span>
    </div>
  );
}

/** Only shown when real students have rated the course. */
export function RatingBadge({ avg, count }: { avg: number | null; count: number }) {
  if (!count || avg == null) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
      <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
      {Number(avg).toFixed(1)}
      <span className="font-normal text-muted-foreground">({count})</span>
    </span>
  );
}

function Instructor({ names }: { names: string[] }) {
  if (!names.length) return null;
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-[10px] font-semibold text-brand-navy" aria-hidden="true">
        {initials(names[0])}
      </span>
      <span className="truncate">{names.join(", ")}</span>
    </p>
  );
}

/** Catalogue card. `layout="list"` gives a horizontal row for list view. */
export function CourseCard({ course, priority = false, layout = "grid" }: { course: CatalogCourse; priority?: boolean; layout?: "grid" | "list" }) {
  const title = (
    <Link
      href={`/courses/${course.slug}`}
      className="after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none"
    >
      {course.title}
    </Link>
  );

  if (layout === "list") {
    return (
      <article className="group surface relative flex flex-col overflow-hidden hover-lift has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/40 sm:flex-row">
        <CourseThumbnail
          path={course.thumbnail_path}
          title={course.title}
          category={course.category_name}
          priority={priority}
          sizes="(min-width: 640px) 288px, 100vw"
          className="shrink-0 sm:aspect-auto sm:w-72"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <LevelBadge level={course.level} />
            <span className="text-xs font-medium text-muted-foreground">{course.category_name}</span>
            <RatingBadge avg={course.rating_avg} count={course.rating_count} />
          </div>
          <h3 className="text-base leading-snug font-semibold text-foreground">{title}</h3>
          {course.short_description ? <p className="line-clamp-2 text-sm text-muted-foreground">{course.short_description}</p> : null}
          <Instructor names={course.instructors} />
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1">
            <Meta course={course} />
            <PriceTag priceMinor={course.price_minor} saleMinor={course.sale_price_minor} currency={course.currency} />
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group surface relative flex flex-col overflow-hidden hover-lift has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/40">
      <div className="p-3 pb-0">
        <CourseThumbnail
          path={course.thumbnail_path}
          title={course.title}
          category={course.category_name}
          priority={priority}
          sizes="(min-width: 1280px) 384px, (min-width: 640px) 50vw, 100vw"
          className="rounded-xl"
        />
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-5 pt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-brand-blue-deep">{course.category_name}</span>
          <LevelBadge level={course.level} className="shrink-0" />
        </div>
        <h3 className="line-clamp-2 text-[1.0625rem] leading-snug font-bold text-brand-navy-deep">{title}</h3>
        {course.short_description ? <p className="line-clamp-2 text-[0.8125rem] leading-relaxed text-muted-foreground">{course.short_description}</p> : null}
        <Instructor names={course.instructors} />
        <Meta course={course} />
        <div className="mt-auto flex items-center justify-between gap-3 border-t pt-4">
          <PriceTag priceMinor={course.price_minor} saleMinor={course.sale_price_minor} currency={course.currency} />
          <span className="flex items-center gap-3">
            <RatingBadge avg={course.rating_avg} count={course.rating_count} />
            <span className="grid size-9 place-items-center rounded-full bg-accent text-brand-blue transition-colors group-hover:bg-brand-blue group-hover:text-white" aria-hidden="true">
              <ArrowRight className="size-4" />
            </span>
          </span>
        </div>
      </div>
    </article>
  );
}

export function CourseCardSkeleton() {
  return (
    <div className="surface overflow-hidden" aria-hidden="true">
      <div className="aspect-[16/9] animate-pulse bg-muted" />
      <div className="grid gap-3 p-5">
        <div className="h-5 w-20 animate-pulse rounded-full bg-muted" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
        <div className="mt-2 h-9 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
