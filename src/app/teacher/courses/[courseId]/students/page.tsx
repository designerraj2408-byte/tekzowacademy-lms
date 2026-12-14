import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { RosterTable } from "@/features/teaching/components/roster-table";
import { getRoster } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Course students" };

export default function CourseStudentsPage({ params }: PageProps<"/teacher/courses/[courseId]/students">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Students params={params} />
    </Suspense>
  );
}

async function Students({ params }: { params: PageProps<"/teacher/courses/[courseId]/students">["params"] }) {
  const { courseId } = await params;
  if (!z.uuid().safeParse(courseId).success) notFound();
  const access = await requirePortal("teacher", `/teacher/courses/${courseId}/students`);
  if (!access.ok) return null;
  const rows = await getRoster(courseId);
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">Progress counts required, published lessons in visible sections.</p>
      <RosterTable rows={rows} />
    </div>
  );
}
