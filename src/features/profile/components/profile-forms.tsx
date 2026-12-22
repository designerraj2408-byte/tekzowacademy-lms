"use client";

import { useActionState } from "react";
import { FormFooter, SelectField, TextField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { changePasswordAction, updateProfileAction } from "../actions";

const ZONES = ["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London", "America/New_York", "America/Los_Angeles", "Australia/Sydney", "UTC"];

export function ProfileForm({ fullName, phone, timezone, email }: { fullName: string; phone: string; timezone: string; email: string }) {
  const [state, action] = useActionState(updateProfileAction, IDLE);
  const zones = ZONES.includes(timezone) ? ZONES : [timezone, ...ZONES];
  return (
    <form action={action} className="grid gap-3">
      <TextField label="Email" name="email" value={email} readOnly disabled hint="Contact support to change your email." />
      <TextField label="Full name" name="fullName" state={state} required maxLength={120} defaultValue={fullName} hint="Printed on your certificates." autoComplete="name" />
      <TextField label="Phone" name="phone" state={state} maxLength={20} defaultValue={phone} type="tel" autoComplete="tel" />
      <SelectField label="Time zone" name="timezone" state={state} defaultValue={timezone} options={zones.map((z) => ({ value: z, label: z }))} hint="Used for live class times." />
      <FormFooter state={state} />
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, IDLE);
  return (
    <form action={action} className="grid gap-3" key={state.status === "success" ? "done" : "form"}>
      <TextField label="Current password" name="current" type="password" state={state} required autoComplete="current-password" />
      <TextField label="New password" name="password" type="password" state={state} required minLength={8} autoComplete="new-password" />
      <TextField label="Confirm new password" name="confirm" type="password" state={state} required autoComplete="new-password" />
      <FormFooter state={state} />
    </form>
  );
}
