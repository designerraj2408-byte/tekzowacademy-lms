"use client";

import { useActionState } from "react";
import { FormFooter, SelectField, TextAreaField, TextField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { changePasswordAction, updateInstructorProfileAction, updateProfileAction } from "../actions";

const ZONES = ["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London", "America/New_York", "America/Los_Angeles", "Australia/Sydney", "UTC"];

export function ProfileForm({ fullName, phone, timezone, email }: { fullName: string; phone: string; timezone: string; email: string }) {
  const [state, action] = useActionState(updateProfileAction, IDLE);
  const zones = ZONES.includes(timezone) ? ZONES : [timezone, ...ZONES];
  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
      <TextField label="Email" name="email" value={email} readOnly disabled hint="Contact support to change your email." />
      <TextField label="Full name" name="fullName" state={state} required maxLength={120} defaultValue={fullName} hint="Printed on your certificates." autoComplete="name" />
      <TextField label="Phone" name="phone" state={state} maxLength={20} defaultValue={phone} type="tel" autoComplete="tel" />
      <SelectField label="Time zone" name="timezone" state={state} defaultValue={timezone} options={zones.map((z) => ({ value: z, label: z }))} hint="Used for live class times." />
      </div>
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

export function InstructorProfileForm({ headline, bio, expertise, years }: { headline: string; bio: string; expertise: string[]; years: number | null }) {
  const [state, action] = useActionState(updateInstructorProfileAction, IDLE);
  return (
    <form action={action} className="grid gap-3">
      <TextField label="Headline" name="headline" state={state} maxLength={120} defaultValue={headline} placeholder="e.g. Senior Full Stack Developer" />
      <TextAreaField label="About you" name="bio" state={state} rows={4} maxLength={2000} defaultValue={bio} />
      <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
        <TextField label="Expertise" name="expertise" state={state} defaultValue={expertise.join(", ")} hint="Comma-separated, e.g. React, Node.js, MongoDB" />
        <TextField label="Years of experience" name="years" type="number" min={0} max={60} state={state} defaultValue={years ?? ""} />
      </div>
      <FormFooter state={state} />
    </form>
  );
}
