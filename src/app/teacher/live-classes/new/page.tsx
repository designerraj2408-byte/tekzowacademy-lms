import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/states/states";
import { Card } from "@/features/teaching/components/form-kit";
import { LiveClassForm } from "@/features/teaching/components/live-class-form";
import { listTeachingCourses } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Schedule live class" };

export default function NewLiveClassPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <New />
    </Suspense>
  );
}

async function New() {
  const access = await requirePortal("teacher", "/teacher/live-classes/new");
  if (!access.ok) return null;
  const courses = await listTeachingCourses(access.user.id);
  return (
    <div className="max-w-3xl">
      <Card title="Schedule a live class">
        {courses.length ? (
          <LiveClassForm courses={courses.map((c) => ({ id: c.id, title: c.title }))} liveClass={null} defaultTimezone={access.user.timezone} />
        ) : (
          <p className="text-sm text-muted-foreground">Create a course first.</p>
        )}
      </Card>
    </div>
  );
}
