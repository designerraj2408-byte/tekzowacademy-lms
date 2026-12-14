import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { Card } from "@/features/teaching/components/form-kit";
import { LiveClassForm } from "@/features/teaching/components/live-class-form";
import { getLiveClassForEditing } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Edit live class" };

export default function EditLiveClassPage({ params }: PageProps<"/teacher/live-classes/[liveClassId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Edit params={params} />
    </Suspense>
  );
}

async function Edit({ params }: { params: PageProps<"/teacher/live-classes/[liveClassId]">["params"] }) {
  const { liveClassId } = await params;
  if (!z.uuid().safeParse(liveClassId).success) notFound();
  const access = await requirePortal("teacher", `/teacher/live-classes/${liveClassId}`);
  if (!access.ok) return null;
  const lc = await getLiveClassForEditing(liveClassId);
  if (!lc) notFound();
  return (
    <div className="max-w-3xl">
      <Card title="Edit live class" description="Changing the start time notifies enrolled students.">
        <LiveClassForm courses={[]} liveClass={lc} defaultTimezone={access.user.timezone} />
      </Card>
    </div>
  );
}
