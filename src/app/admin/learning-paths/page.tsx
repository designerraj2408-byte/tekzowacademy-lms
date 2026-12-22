import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { deleteLearningPathAction, removePathCourseAction } from "@/features/admin/content-actions";
import { Pill } from "@/features/admin/components/admin-parts";
import { AddPathCourseForm, LearningPathForm } from "@/features/admin/components/content-forms";
import { InlineAction } from "@/features/admin/components/inline-action";
import { LEVEL_LABEL } from "@/features/courses/constants";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Learning paths" };

export default function LearningPathsAdminPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Paths />
    </Suspense>
  );
}

async function Paths() {
  const access = await requirePortal("admin", "/admin/learning-paths");
  if (!access.ok) return null;
  const supabase = await createClient();
  const [paths, links, courses, categories] = await Promise.all([
    supabase.from("learning_paths").select("*").order("sort_order").order("title"),
    supabase.from("learning_path_courses").select("path_id, course_id, stage, courses(title)"),
    supabase.from("courses").select("id, title").eq("status", "published").order("title"),
    supabase.from("categories").select("id, name").order("sort_order"),
  ]);
  const allCourses = courses.data ?? [];
  return (
    <>
      <PageHeader title="Learning paths" description="Career paths on the website. Link published courses to each stage; without links, a path shows its category's courses." />
      <div className="grid gap-4">
        <Card title="New learning path"><LearningPathForm categories={categories.data ?? []} /></Card>
        {(paths.data ?? []).map((p) => {
          const linked = (links.data ?? []).filter((l) => l.path_id === p.id);
          const available = allCourses.filter((c) => !linked.some((l) => l.course_id === c.id));
          return (
            <details key={p.id} className="group surface">
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{p.title}</span>
                  <span className="text-xs text-muted-foreground">/{p.slug}</span>
                  {p.is_published ? <Pill tone="success">Published</Pill> : <Pill>Draft</Pill>}
                </span>
                <span className="text-sm text-muted-foreground">{linked.length} linked · <span className="group-open:hidden">Edit</span><span className="hidden group-open:inline">Close</span></span>
              </summary>
              <div className="grid gap-5 border-t px-5 py-4">
                <LearningPathForm p={p} categories={categories.data ?? []} />
                <div className="grid gap-3 border-t pt-4">
                  <h3 className="text-sm font-semibold">Courses in this path</h3>
                  {linked.length ? (
                    <ul className="divide-y rounded-lg border">
                      {linked.map((l) => (
                        <li key={l.course_id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-sm">
                          <span>{l.courses?.title ?? "Course"} <span className="text-xs text-muted-foreground">· {LEVEL_LABEL[l.stage]}</span></span>
                          <InlineAction action={removePathCourseAction} fields={{ pathId: p.id, courseId: l.course_id }} label="Remove" variant="ghost" />
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-xs text-muted-foreground">None linked yet.</p>}
                  <AddPathCourseForm pathId={p.id} courses={available} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                  {p.is_published ? <Link href={`/learning-paths/${p.slug}`} target="_blank" className="inline-flex items-center gap-1 text-sm text-brand-blue">View on site <ExternalLink className="size-3.5" aria-hidden="true" /></Link> : <span />}
                  <InlineAction action={deleteLearningPathAction} fields={{ pathId: p.id }} label="Delete path" variant="destructive" confirm={`Delete the "${p.title}" path? This can't be undone.`} />
                </div>
              </div>
            </details>
          );
        })}
      </div>
    </>
  );
}
