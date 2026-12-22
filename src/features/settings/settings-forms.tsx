"use client";

import { useActionState } from "react";
import { CheckboxField, FormFooter, TextAreaField, TextField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { saveContactSettingsAction, savePolicyAction, saveWebsiteContentAction } from "./actions";
import type { HomeStat, SocialLinks } from "./queries";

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

const SOCIAL_LABEL = { facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn", youtube: "YouTube", x: "X (Twitter)" } as const;

export function WebsiteContentForm({ stats, showPartners, social }: { stats: HomeStat[]; showPartners: boolean; social: SocialLinks }) {
  const [state, action] = useActionState(saveWebsiteContentAction, IDLE);
  return (
    <form action={action} className="grid gap-5">
      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-semibold">Home page statistics</legend>
        <p className="-mt-1 text-xs text-muted-foreground">Up to four. Only publish numbers you can verify. Use auto:courses, auto:instructors, auto:learners or auto:hours to show a live count from the database.</p>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="grid gap-3 sm:grid-cols-[1.4fr_1fr]">
            <TextField label={`Label ${i + 1}`} name={`stat_label_${i}`} state={state} maxLength={40} defaultValue={stats[i]?.label} />
            <TextField label="Value" name={`stat_value_${i}`} state={state} maxLength={24} defaultValue={stats[i]?.value} placeholder="e.g. 8,000+ or auto:courses" />
          </div>
        ))}
      </fieldset>
      <CheckboxField label="Show the partners strip on the home page" name="show_partners" defaultChecked={showPartners} hint="Turn off until every logo shown is an approved partner." />
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-1 text-sm font-semibold">Social media links (footer)</legend>
        {(Object.keys(SOCIAL_LABEL) as (keyof typeof SOCIAL_LABEL)[]).map((k) => (
          <TextField key={k} label={SOCIAL_LABEL[k]} name={`social_${k}`} type="url" state={state} defaultValue={social[k]} placeholder="https://…" />
        ))}
      </fieldset>
      <FormFooter state={state} />
    </form>
  );
}
