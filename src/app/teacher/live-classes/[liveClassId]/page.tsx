import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { Card } from "@/features/teaching/components/form-kit";
import { LiveClassForm } from "@/features/teaching/components/live-class-form";
import { RecordingForm } from "@/features/teaching/components/recording-form";
import { LocalTime } from "@/components/states/local-time";
import { getRoster } from "@/features/teaching/queries";
import { createClient } from "@/lib/supabase/server";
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
  const supabase = await createClient();
  const [{ data: att }, roster] = await Promise.all([
    supabase.from("live_class_attendance").select("student_id, joined_at, join_count").eq("live_class_id", lc.id).order("joined_at"),
    getRoster(lc.course_id).catch(() => []),
  ]);
  const names = new Map(roster.map((r) => [r.student_id, r.full_name]));
  const attendees = att ?? [];
  return (
    <div className="grid max-w-3xl gap-5">
      <Card title="Edit live class" description="Changing the start time notifies enrolled students.">
        <LiveClassForm courses={[]} liveClass={lc} defaultTimezone={access.user.timezone} />
      </Card>
      <Card title="Recording" description="Share a link to the recording (for example an unlisted YouTube video or a Drive link).">
        <RecordingForm liveClassId={lc.id} recordingUrl={lc.recording_url} />
      </Card>
      <Card title={`Attendance (${attendees.length}${roster.length ? ` of ${roster.length} enrolled` : ""})`} description="Students are marked present when they use the Join button.">
        {attendees.length ? (
          <ul className="divide-y text-sm">
            {attendees.map((a) => (
              <li key={a.student_id} className="flex items-center justify-between gap-3 py-2">
                <span className="font-medium">{names.get(a.student_id) ?? "Student"}</span>
                <span className="text-xs text-muted-foreground">Joined <LocalTime iso={a.joined_at} />{a.join_count > 1 ? ` · ${a.join_count} times` : ""}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No one has joined yet.</p>
        )}
      </Card>
    </div>
  );
}
