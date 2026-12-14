"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { deleteAssignmentAction, saveAssignmentAction } from "../actions";
import { IDLE, TIMEZONES, utcIsoToZonedLocal } from "../schemas";
import { CheckboxField, FormFooter, SaveButton, SelectField, TextAreaField, TextField } from "./form-kit";

type A = {
  id: string;
  title: string;
  instructions: string;
  lesson_id: string | null;
  due_at: string | null;
  max_score: number;
  allowed_file_types: string[];
  max_file_size: number;
  allow_text: boolean;
  allow_late: boolean;
  allow_resubmission: boolean;
  is_published: boolean;
} | null;

export function AssignmentForm({ courseId, assignment, lessons, timezone }: { courseId: string; assignment: A; lessons: { id: string; label: string }[]; timezone: string }) {
  const [state, action] = useActionState(saveAssignmentAction, IDLE);
  const router = useRouter();
  const [deleting, startDelete] = useTransition();
  const tz = (TIMEZONES as readonly string[]).includes(timezone) ? timezone : "Asia/Kolkata";
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="assignmentId" value={assignment?.id ?? ""} />
      <TextField label="Title" name="title" state={state} defaultValue={assignment?.title} required maxLength={160} />
      <TextAreaField label="Instructions" name="instructions" state={state} defaultValue={assignment?.instructions} rows={8} maxLength={20000} />
      <SelectField label="Show in lesson (optional)" name="lessonId" state={state} defaultValue={assignment?.lesson_id ?? ""} options={[{ value: "", label: "Not linked to a lesson" }, ...lessons.map((l) => ({ value: l.id, label: l.label }))]} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Due date (optional)" name="dueAt" type="datetime-local" state={state} defaultValue={assignment?.due_at ? utcIsoToZonedLocal(assignment.due_at, tz) : ""} />
        <SelectField label="Time zone" name="timezone" state={state} defaultValue={tz} options={TIMEZONES.map((t) => ({ value: t, label: t }))} />
        <TextField label="Max score" name="maxScore" type="number" min={1} max={1000} state={state} defaultValue={assignment?.max_score ?? 100} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Allowed file types"
          name="allowedFileTypes"
          state={state}
          defaultValue={(assignment?.allowed_file_types ?? ["pdf", "zip", "png", "jpg", "docx"]).join(", ")}
          hint="Comma-separated extensions. Leave blank for text answers only."
        />
        <TextField label="Max file size (MB)" name="maxFileMb" type="number" min={1} max={50} state={state} defaultValue={assignment ? Math.round(assignment.max_file_size / 1048576) : 10} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <CheckboxField label="Allow written answers" name="allowText" defaultChecked={assignment?.allow_text ?? true} />
        <CheckboxField label="Accept late submissions" name="allowLate" defaultChecked={assignment?.allow_late ?? true} />
        <CheckboxField label="Allow resubmission" name="allowResubmission" defaultChecked={assignment?.allow_resubmission ?? false} hint="A resubmission clears the previous grade." />
        <CheckboxField label="Published" name="published" defaultChecked={assignment?.is_published ?? false} hint="Visible to enrolled students." />
      </div>
      <FormFooter state={state}>
        <SaveButton>{assignment ? "Save assignment" : "Create assignment"}</SaveButton>
        {assignment ? (
          <Button
            type="button"
            variant="ghost"
            className="h-10 text-destructive"
            disabled={deleting}
            onClick={() =>
              window.confirm("Delete this assignment?") &&
              startDelete(async () => {
                const r = await deleteAssignmentAction(courseId, assignment.id);
                if (r.ok) router.push(`/teacher/courses/${courseId}/assessments`);
                else window.alert(r.error);
              })
            }
          >
            Delete
          </Button>
        ) : null}
      </FormFooter>
    </form>
  );
}
