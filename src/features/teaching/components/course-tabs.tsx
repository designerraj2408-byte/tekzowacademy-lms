"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { seg: "", label: "Details" },
  { seg: "/curriculum", label: "Curriculum" },
  { seg: "/pricing", label: "Pricing" },
  { seg: "/assessments", label: "Assessments" },
  { seg: "/students", label: "Students" },
  { seg: "/publish", label: "Publish" },
] as const;

function activeSeg(pathname: string | null, base: string) {
  if (!pathname) return null;
  const rest = pathname.slice(base.length);
  if (rest === "" ) return "";
  if (rest.startsWith("/lessons")) return "/curriculum";
  if (rest.startsWith("/assignments") || rest.startsWith("/quizzes")) return "/assessments";
  return TABS.find((t) => t.seg && rest.startsWith(t.seg))?.seg ?? null;
}

export function CourseTabsWithPath({ courseId }: { courseId: string }) {
  return <CourseTabs courseId={courseId} pathname={usePathname()} />;
}

export function CourseTabs({ courseId, pathname }: { courseId: string; pathname: string | null }) {
  const base = `/teacher/courses/${courseId}`;
  const current = activeSeg(pathname, base);
  return (
    <nav aria-label="Course builder" className="-mx-1 flex overflow-x-auto border-b">
      {TABS.map((t) => (
        <Link
          key={t.label}
          href={`${base}${t.seg}`}
          aria-current={current === t.seg ? "page" : undefined}
          className={cn(
            "-mb-px border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            current === t.seg ? "border-brand-cyan text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
