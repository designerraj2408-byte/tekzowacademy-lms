"use client";

import { useActionState } from "react";
import { FormFooter, SaveButton, TextField } from "./form-kit";
import { IDLE } from "../schemas";
import { saveRecordingAction } from "../actions";

export function RecordingForm({ liveClassId, recordingUrl }: { liveClassId: string; recordingUrl: string | null }) {
  const [state, action] = useActionState(saveRecordingAction, IDLE);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="liveClassId" value={liveClassId} />
      <TextField label="Recording link" name="recordingUrl" type="url" state={state} defaultValue={recordingUrl ?? ""} placeholder="https://…" hint="Enrolled students see a Watch recording button after the class ends. Leave empty to remove it." />
      <FormFooter state={state}><SaveButton>Save recording link</SaveButton></FormFooter>
    </form>
  );
}
