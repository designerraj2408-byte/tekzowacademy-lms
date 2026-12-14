import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { Card } from "@/features/teaching/components/form-kit";
import { LessonForm } from "@/features/teaching/components/lesson-form";
import { ResourcesManager } from "@/features/teaching/components/resources-manager";
import { getLessonForEditing } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Edit lesson" };

type P = PageProps<"/teacher/courses/[courseId]/lessons/[lessonId]">;

export default function LessonEditPage({ params }: P) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Edit params={params} />
    </Suspense>
  );
}

async function Edit({ params }: { params: P["params"] }) {
  const { courseId, lessonId } = await params;
  if (!z.uuid().safeParse(courseId).success || !z.uuid().safeParse(lessonId).success) notFound();
  const access = await requirePortal("teacher", `/teacher/courses/${courseId}/lessons/${lessonId}`);
  if (!access.ok) return null;
  const lesson = await getLessonForEditing(courseId, lessonId);
  if (!lesson) notFound();
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/teacher/courses/${courseId}/curriculum`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {lesson.sectionTitle}
        </Link>
        <Link href={`/student/learn/${courseId}/${lessonId}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue-deep hover:underline">
          <Eye className="size-4" aria-hidden="true" />
          Preview as student
        </Link>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card title="Lesson">
          <LessonForm courseId={courseId} lesson={lesson} />
        </Card>
        <div className="grid content-start">
          <Card title="Resources" description="Files and links shown in the lesson's Resources tab.">
            <ResourcesManager courseId={courseId} lessonId={lessonId} resources={lesson.resources} />
          </Card>
        </div>
      </div>
    </div>
  );
}
