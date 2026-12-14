import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PageLoading } from "@/components/states/states";
import { getActiveCategories } from "@/features/courses/queries";
import { NewCourseForm } from "@/features/teaching/components/new-course-form";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "New course" };

export default function NewCoursePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <NewCourse />
    </Suspense>
  );
}

async function NewCourse() {
  const access = await requirePortal("teacher", "/teacher/courses/new");
  if (!access.ok) return null;
  const categories = await getActiveCategories();
  return (
    <div className="mx-auto grid max-w-xl gap-6">
      <Link href="/teacher/courses" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        My courses
      </Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New course</h1>
        <p className="mt-1 text-sm text-muted-foreground">Start with a title and category. You can change everything later; nothing is public until an admin approves it.</p>
      </div>
      <div className="rounded-xl border bg-card p-5">
        <NewCourseForm categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
      </div>
    </div>
  );
}
