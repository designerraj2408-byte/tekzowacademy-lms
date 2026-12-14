"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cancelLiveClassAction, saveLiveClassAction } from "../actions";
import { IDLE, TIMEZONES, utcIsoToZonedLocal } from "../schemas";
import { FormFooter, SaveButton, SelectField, TextAreaField, TextField } from "./form-kit";

type LiveClass = {
  id: string;
  course_id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string;
  timezone: string;
  meeting_provider: string;
  meeting_url: string;
  status: string;
} | null;

export function LiveClassForm({ courses, liveClass, defaultTimezone }: { courses: { id: string; title: string }[]; liveClass: LiveClass; defaultTimezone: string }) {
  const [state, action] = useActionState(saveLiveClassAction, IDLE);
  const router = useRouter();
  const [cancelling, start] = useTransition();
  const tz = liveClass?.timezone ?? ((TIMEZONES as readonly string[]).includes(defaultTimezone) ? defaultTimezone : "Asia/Kolkata");
  const duration = liveClass ? Math.round((new Date(liveClass.ends_at).getTime() - new Date(liveClass.starts_at).getTime()) / 60000) : 60;
  const readOnly = liveClass !== null && liveClass.status !== "scheduled";
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="liveClassId" value={liveClass?.id ?? ""} />
      <fieldset disabled={readOnly} className="grid gap-4">
        {liveClass ? (
          <input type="hidden" name="courseId" value={liveClass.course_id} />
        ) : (
          <SelectField label="Course" name="courseId" state={state} defaultValue="" required options={[{ value: "", label: "Choose a course…" }, ...courses.map((c) => ({ value: c.id, label: c.title }))]} />
        )}
        <TextField label="Title" name="title" state={state} defaultValue={liveClass?.title} required maxLength={160} />
        <TextAreaField label="Description (optional)" name="description" state={state} defaultValue={liveClass?.description} rows={3} maxLength={5000} />
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label="Starts" name="startsAt" type="datetime-local" state={state} required defaultValue={liveClass ? utcIsoToZonedLocal(liveClass.starts_at, tz) : ""} />
          <SelectField label="Time zone" name="timezone" state={state} defaultValue={tz} options={TIMEZONES.map((t) => ({ value: t, label: t }))} />
          <TextField label="Length (minutes)" name="durationMinutes" type="number" min={15} max={720} step={5} state={state} defaultValue={duration} />
        </div>
        <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
          <SelectField
            label="Platform"
            name="provider"
            state={state}
            defaultValue={liveClass?.meeting_provider ?? "google_meet"}
            options={[
              { value: "google_meet", label: "Google Meet" },
              { value: "zoom", label: "Zoom" },
              { value: "teams", label: "Microsoft Teams" },
              { value: "other", label: "Other" },
            ]}
          />
          <TextField label="Meeting link" name="meetingUrl" state={state} defaultValue={liveClass?.meeting_url} placeholder="https://…" required hint="Only enrolled students can see this link." />
        </div>
      </fieldset>
      {readOnly ? (
        <p className="text-sm text-muted-foreground">This class is {liveClass?.status} and can no longer be edited.</p>
      ) : (
        <FormFooter state={state}>
          <SaveButton>{liveClass ? "Save changes" : "Schedule class"}</SaveButton>
          {liveClass ? (
            <Button
              type="button"
              variant="ghost"
              className="h-10 text-destructive"
              disabled={cancelling}
              onClick={() =>
                window.confirm("Cancel this class? Enrolled students will be notified.") &&
                start(async () => {
                  const r = await cancelLiveClassAction(liveClass.id);
                  if (!r.ok) window.alert(r.error);
                  router.refresh();
                })
              }
            >
              Cancel class
            </Button>
          ) : null}
        </FormFooter>
      )}
    </form>
  );
}
