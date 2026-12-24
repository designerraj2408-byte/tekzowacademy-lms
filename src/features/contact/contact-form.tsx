"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarDays, FileText, MessageSquare } from "lucide-react";
import { FormFooter, SaveButton, TextAreaField, TextField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { cn } from "@/lib/utils";
import { sendContactAction } from "./actions";
import { MEETING_SLOTS } from "./slots";

const KINDS = [
  { id: "message", label: "Send a Message", icon: MessageSquare, intro: "Ask about a course, admissions or your account.", cta: "Send message", subject: "Subject", body: "Message" },
  { id: "meeting", label: "Book a Meeting", icon: CalendarDays, intro: "Pick a date and time that suits you. We'll contact you to confirm it.", cta: "Request meeting", subject: "Topic", body: "What would you like to discuss?" },
  { id: "quote", label: "Request a Quote", icon: FileText, intro: "For group training, colleges and companies.", cta: "Request quote", subject: "Organisation", body: "Courses, group size and timing" },
] as const;

type Kind = (typeof KINDS)[number]["id"];

export function ContactForm() {
  const params = useSearchParams();
  const initial = KINDS.find((k) => k.id === params.get("type"))?.id ?? "message";
  const [kind, setKind] = useState<Kind>(initial);
  return (
    <div className="surface overflow-hidden">
      <div role="group" aria-label="How can we help?" className="flex overflow-x-auto border-b bg-accent/50 [scrollbar-width:none]">
        {KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            aria-pressed={kind === k.id}
            onClick={() => setKind(k.id)}
            className={cn(
              "inline-flex h-14 flex-1 items-center justify-center gap-2 border-b-2 px-4 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none focus-visible:ring-inset",
              kind === k.id ? "border-brand-blue bg-white text-brand-blue-deep" : "border-transparent text-[#41507a] hover:text-brand-blue",
            )}
          >
            <k.icon className="size-4" aria-hidden="true" />
            {k.label}
          </button>
        ))}
      </div>
      <Fields key={kind} kind={kind} subject={(params.get("subject") ?? "").slice(0, 150)} />
    </div>
  );
}

function Fields({ kind, subject }: { kind: Kind; subject: string }) {
  const [state, action] = useActionState(sendContactAction, IDLE);
  const [slot, setSlot] = useState("");
  const k = KINDS.find((x) => x.id === kind)!;
  if (state.status === "success") {
    return <p role="status" className="m-6 rounded-xl border border-success/40 bg-success/10 p-5 font-medium">{state.message}</p>;
  }
  const slotError = state.fieldErrors?.slot?.[0];
  return (
    <form action={action} className="grid gap-4 p-5 sm:p-6">
      <p className="text-sm text-muted-foreground">{k.intro}</p>
      <input type="hidden" name="kind" value={kind} />
      <div aria-hidden="true" className="hidden">
        <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {kind === "meeting" ? (
        <div className="grid gap-4 rounded-xl bg-accent/50 p-4 sm:grid-cols-[12rem_1fr]">
          <TextField label="Preferred date" name="date" type="date" state={state} required />
          <fieldset>
            <legend className="text-sm font-medium">Preferred time (IST)</legend>
            <input type="hidden" name="slot" value={slot} />
            <div className="mt-1.5 flex flex-wrap gap-2">
              {MEETING_SLOTS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={slot === t}
                  onClick={() => setSlot(t)}
                  className={cn("h-10 rounded-lg border px-3 text-sm font-medium transition-colors", slot === t ? "border-brand-blue bg-brand-blue text-white" : "bg-white text-brand-navy-deep hover:border-brand-blue")}
                >
                  {t}
                </button>
              ))}
            </div>
            {slotError ? <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">{slotError}</p> : null}
          </fieldset>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Name" name="name" state={state} required maxLength={120} autoComplete="name" />
        <TextField label="Email" name="email" type="email" state={state} required maxLength={254} autoComplete="email" />
        <TextField label="Phone (optional)" name="phone" type="tel" state={state} maxLength={20} autoComplete="tel" />
        <TextField label={k.subject} name="subject" state={state} maxLength={150} defaultValue={subject} />
      </div>
      <TextAreaField label={k.body} name="message" state={state} required maxLength={5000} rows={5} />
      <FormFooter state={state}>
        <SaveButton>{k.cta}</SaveButton>
      </FormFooter>
    </form>
  );
}
