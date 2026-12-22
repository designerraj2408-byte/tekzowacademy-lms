"use client";

import { useActionState, useState } from "react";
import { FormFooter, SaveButton, SelectField, TextAreaField, TextField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { createTicketAction, replyTicketAction } from "../actions";

export function NewTicketForm() {
  const [state, action] = useActionState(createTicketAction, IDLE);
  return (
    <form action={action} className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
        <TextField label="Subject" name="subject" state={state} required maxLength={160} />
        <SelectField
          label="Topic"
          name="category"
          state={state}
          options={[
            { value: "general", label: "General" },
            { value: "course", label: "Course content" },
            { value: "payment", label: "Payment or refund" },
            { value: "technical", label: "Technical problem" },
            { value: "certificate", label: "Certificate" },
          ]}
        />
      </div>
      <TextAreaField label="How can we help?" name="body" state={state} required maxLength={5000} rows={5} />
      <FormFooter state={state}>
        <SaveButton>Send to support</SaveButton>
      </FormFooter>
    </form>
  );
}

export function ReplyForm({ ticketId }: { ticketId: string }) {
  const [state, action] = useActionState(replyTicketAction, IDLE);
  const [sent, setSent] = useState(0);
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (state.status === "success") setSent((n) => n + 1);
  }
  return (
    <form action={action} className="grid gap-3" key={sent}>
      <input type="hidden" name="ticketId" value={ticketId} />
      <TextAreaField label="Reply" name="body" state={state} required maxLength={5000} rows={4} />
      <FormFooter state={state}>
        <SaveButton>Send reply</SaveButton>
      </FormFooter>
    </form>
  );
}
