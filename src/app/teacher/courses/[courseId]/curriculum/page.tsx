import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { CurriculumEditor } from "@/features/teaching/components/curriculum-editor";
import { getCurriculumForEditing } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Curriculum" };

export default function CurriculumPage({ params }: PageProps<"/teacher/courses/[courseId]/curriculum">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Curriculum params={params} />
    </Suspense>
  );
}

async function Curriculum({ params }: { params: PageProps<"/teacher/courses/[courseId]/curriculum">["params"] }) {
  const { courseId } = await params;
  if (!z.uuid().safeParse(courseId).success) notFound();
  const access = await requirePortal("teacher", `/teacher/courses/${courseId}/curriculum`);
  if (!access.ok) return null;
  const sections = await getCurriculumForEditing(courseId);
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">
        Students only see <strong>visible</strong> sections and <strong>published</strong> lessons. Use the arrows to change the order.
      </p>
      <CurriculumEditor courseId={courseId} sections={sections} />
    </div>
  );
}
