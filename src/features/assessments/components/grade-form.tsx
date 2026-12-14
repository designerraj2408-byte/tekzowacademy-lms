"use client";

import { useActionState, useId } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { gradeSubmissionAction, type GradeState } from "../actions";

export function GradeForm({
  submissionId,
  maxScore,
  score,
  feedback,
}: {
  submissionId: string;
  maxScore: number;
  score: number | null;
  feedback: string | null;
}) {
  const [state, action, pending] = useActionState<GradeState, FormData>(gradeSubmissionAction, { status: "idle" });
  const scoreId = useId();
  const fbId = useId();
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="submissionId" value={submissionId} />
      <div className="grid gap-1.5">
        <label htmlFor={scoreId} className="text-sm font-medium">
          Score (0–{maxScore})
        </label>
        <input
          id={scoreId}
          name="score"
          type="number"
          inputMode="decimal"
          min={0}
          max={maxScore}
          step="0.5"
          required
          defaultValue={score ?? ""}
          className="h-10 w-32 rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={fbId} className="text-sm font-medium">
          Feedback for the student
        </label>
        <textarea
          id={fbId}
          name="feedback"
          rows={6}
          maxLength={10_000}
          defaultValue={feedback ?? ""}
          className="w-full rounded-lg border border-input bg-white p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>
      {state.message ? (
        <p role={state.status === "error" ? "alert" : "status"} className={state.status === "error" ? "text-sm text-destructive" : "text-sm text-success"}>
          {state.message}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="h-10 w-fit px-5">
        {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
        {score === null ? "Save grade" : "Update grade"}
      </Button>
    </form>
  );
}
