"use client";

import { useActionState } from "react";
import { reviewCourseAction } from "../actions";
import { IDLE } from "../schemas";
import { FormFooter, TextAreaField } from "./form-kit";

export function ReviewForm({ courseId }: { courseId: string }) {
  const [state, action] = useActionState(reviewCourseAction, IDLE);
  if (state.status === "success") {
    return (
      <p role="status" className="text-sm text-success">
        {state.message}
      </p>
    );
  }
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="courseId" value={courseId} />
      <TextAreaField label="Note to the teacher" name="note" state={state} rows={2} maxLength={2000} hint="Required when requesting changes." />
      <FormFooter state={state}>
        <button type="submit" name="decision" value="approve" className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Approve and publish
        </button>
        <button
          type="submit"
          name="decision"
          value="reject"
          className="h-10 rounded-lg border px-4 text-sm font-medium hover:bg-muted"
        >
          Request changes
        </button>
      </FormFooter>
    </form>
  );
}
