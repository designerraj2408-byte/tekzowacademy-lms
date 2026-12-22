"use client";

import { useActionState } from "react";
import { FormFooter, TextAreaField, TextField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { saveContactSettingsAction, savePolicyAction } from "./actions";

export function ContactSettingsForm({ contact }: { contact: { phone: string; email: string; address: string; whatsapp: string } }) {
  const [state, action] = useActionState(saveContactSettingsAction, IDLE);
  return (
    <form action={action} className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Phone" name="phone" state={state} required defaultValue={contact.phone} />
        <TextField label="WhatsApp number" name="whatsapp" state={state} required defaultValue={contact.whatsapp} hint="With country code, digits only" />
      </div>
      <TextField label="Email" name="email" type="email" state={state} required defaultValue={contact.email} />
      <TextField label="Address" name="address" state={state} required defaultValue={contact.address} />
      <FormFooter state={state} />
    </form>
  );
}

export function PolicyForm({ policyKey, text }: { policyKey: "policy_privacy" | "policy_terms" | "policy_refund"; text: string }) {
  const [state, action] = useActionState(savePolicyAction, IDLE);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="key" value={policyKey} />
      <TextAreaField label="Text" name="text" state={state} required rows={8} maxLength={20000} defaultValue={text} hint="Leave a blank line between paragraphs." />
      <FormFooter state={state} />
    </form>
  );
}
