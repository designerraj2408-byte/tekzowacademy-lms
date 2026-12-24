"use client";

import { useMemo, useState } from "react";
import { CourseCard } from "@/features/courses/components/course-card";
import type { CatalogCourse } from "@/features/courses/queries";
import { cn } from "@/lib/utils";

const FILTERS = [
  { id: "all", label: "All Courses" },
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Intermediate" },
  { id: "professional", label: "Advanced" },
  { id: "live", label: "Live Classes" },
  { id: "self_paced", label: "Self-Paced" },
  { id: "hybrid", label: "Hybrid" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

function matches(c: CatalogCourse, f: FilterId) {
  if (f === "all") return true;
  if (f === "beginner" || f === "intermediate" || f === "professional") return c.level === f;
  return c.format === f;
}

/** Featured course grid with instant level/format filter chips. */
export function FeaturedCourses({ courses }: { courses: CatalogCourse[] }) {
  const [filter, setFilter] = useState<FilterId>("all");
  const shown = useMemo(() => courses.filter((c) => matches(c, filter)).slice(0, 6), [courses, filter]);
  return (
    <div className="mt-8">
      <div role="tablist" aria-label="Filter courses" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTERS.map((f) => {
          const count = courses.filter((c) => matches(c, f.id)).length;
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors",
                active ? "border-brand-navy-deep bg-brand-navy-deep text-white" : "bg-white text-muted-foreground hover:border-brand-blue hover:text-brand-blue",
              )}
            >
              {f.label}
              <span className={cn("text-xs tabular-nums", active ? "text-white/60" : "text-muted-foreground/70")}>{count}</span>
            </button>
          );
        })}
      </div>
      {shown.length ? (
        <div key={filter} className="stagger mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c, i) => (
            <CourseCard key={c.id} course={c} priority={i < 3} />
          ))}
        </div>
      ) : (
        <p className="mt-8 rounded-xl border border-dashed bg-white p-10 text-center text-sm text-muted-foreground">
          No published courses match this filter yet.
        </p>
      )}
    </div>
  );
}
