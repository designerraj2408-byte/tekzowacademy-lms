"use client";

import { useActionState } from "react";
import { FormFooter, SaveButton, SelectField, TextAreaField, TextField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { sendAnnouncementAction } from "../actions";

export function AnnouncementForm() {
  const [state, action] = useActionState(sendAnnouncementAction, IDLE);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm("Send this announcement now? It can't be unsent.")) e.preventDefault();
      }}
      className="grid gap-3"
      key={state.status === "success" ? state.message : "form"}
    >
      <TextField label="Title" name="title" state={state} required maxLength={200} />
      <TextAreaField label="Message" name="body" state={state} rows={4} maxLength={2000} />
      <SelectField
        label="Send to"
        name="audience"
        state={state}
        defaultValue="everyone"
        options={[
          { value: "everyone", label: "Everyone (all active accounts)" },
          { value: "teacher", label: "Teachers" },
          { value: "admin", label: "Admins" },
        ]}
      />
      <FormFooter state={state}>
        <SaveButton>Send announcement</SaveButton>
      </FormFooter>
    </form>
  );
}
