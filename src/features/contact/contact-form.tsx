"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { FormFooter, SaveButton, TextAreaField, TextField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { sendContactAction } from "./actions";

export function ContactForm() {
  const [state, action] = useActionState(sendContactAction, IDLE);
  const subject = (useSearchParams().get("subject") ?? "").slice(0, 200);
  if (state.status === "success") {
    return <p role="status" className="rounded-xl border border-success/40 bg-success/10 p-5 font-medium">{state.message}</p>;
  }
  return (
    <form action={action} className="grid gap-3">
      <div aria-hidden="true" className="hidden">
        <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Name" name="name" state={state} required maxLength={120} autoComplete="name" />
        <TextField label="Email" name="email" type="email" state={state} required maxLength={254} autoComplete="email" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Phone (optional)" name="phone" type="tel" state={state} maxLength={20} autoComplete="tel" />
        <TextField label="Subject" name="subject" state={state} maxLength={200} defaultValue={subject} />
      </div>
      <TextAreaField label="Message" name="message" state={state} required maxLength={5000} rows={5} />
      <FormFooter state={state}>
        <SaveButton>Send message</SaveButton>
      </FormFooter>
    </form>
  );
}
