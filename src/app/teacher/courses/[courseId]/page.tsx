import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { getActiveCategories } from "@/features/courses/queries";
import { CourseDetailsForm } from "@/features/teaching/components/course-details-form";
import { Card } from "@/features/teaching/components/form-kit";
import { ThumbnailUploader } from "@/features/teaching/components/thumbnail-uploader";
import { getCourseForEditing } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";
import { publicStorageUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "Course details" };

export default function CourseDetailsPage({ params }: PageProps<"/teacher/courses/[courseId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Details params={params} />
    </Suspense>
  );
}

async function Details({ params }: { params: PageProps<"/teacher/courses/[courseId]">["params"] }) {
  const { courseId } = await params;
  if (!z.uuid().safeParse(courseId).success) notFound();
  const access = await requirePortal("teacher", `/teacher/courses/${courseId}`);
  if (!access.ok) return null;
  const [course, categories] = await Promise.all([getCourseForEditing(courseId), getActiveCategories()]);
  if (!course) notFound();
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <Card title="Course details" description="What students see on the course page.">
        <CourseDetailsForm course={course} categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
      </Card>
      <div className="grid content-start gap-6">
        <Card title="Thumbnail">
          <ThumbnailUploader courseId={course.id} currentUrl={publicStorageUrl("course-thumbnails", course.thumbnail_path)} />
        </Card>
      </div>
    </div>
  );
}
