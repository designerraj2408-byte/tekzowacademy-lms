"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, FileText, MessageSquare } from "lucide-react";
import { FormFooter, SaveButton, TextAreaField, TextField } from "@/features/teaching/components/form-kit";
import { monthGrid, shiftMonth } from "@/features/learning/calendar";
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
              kind === k.id ? "border-brand-navy-deep bg-brand-navy-deep text-white" : "border-transparent text-[#41507a] hover:text-brand-blue",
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
        <div className="grid gap-6 rounded-2xl bg-accent/50 p-4 sm:p-5 md:grid-cols-[1.1fr_1fr]">
          <DatePicker error={state.fieldErrors?.date?.[0]} />
          <fieldset>
            <legend className="text-sm font-medium">Preferred time (IST)</legend>
            <input type="hidden" name="slot" value={slot} />
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {MEETING_SLOTS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={slot === t}
                  onClick={() => setSlot(t)}
                  className={cn("h-11 rounded-lg border px-3 text-sm font-medium transition-colors", slot === t ? "border-brand-blue bg-brand-blue text-white" : "bg-white text-brand-navy-deep hover:border-brand-blue")}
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
        <SaveButton className="h-12 w-full text-base">{k.cta}</SaveButton>
      </FormFooter>
    </form>
  );
}

/** Month calendar that fills the form's `date` field (YYYY-MM-DD, IST days). */
function DatePicker({ error }: { error?: string }) {
  const [today] = useState(() => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()));
  const [month, setMonth] = useState(today.slice(0, 7));
  const [date, setDate] = useState("");
  const name = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { ...o, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
  const nav = "grid size-9 place-items-center rounded-full bg-white text-brand-blue shadow-card transition-colors hover:bg-brand-blue hover:text-white disabled:pointer-events-none disabled:opacity-40";
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium">Preferred date</legend>
      <input type="hidden" name="date" value={date} />
      <div className="mt-3 flex items-center justify-between">
        <p className="font-bold text-brand-navy-deep" aria-live="polite">{name(`${month}-01`, { month: "long", year: "numeric" })}</p>
        <div className="flex gap-1.5">
          <button type="button" aria-label="Previous month" disabled={month <= today.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, -1))} className={nav}><ChevronLeft className="size-4" aria-hidden="true" /></button>
          <button type="button" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))} className={nav}><ChevronRight className="size-4" aria-hidden="true" /></button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-y-1 text-center">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} aria-hidden="true" className="pb-1 text-[11px] font-medium text-muted-foreground">{d}</span>)}
        {monthGrid(month).map((d) =>
          d.inMonth ? (
            <button
              key={d.date}
              type="button"
              disabled={d.date < today}
              aria-pressed={date === d.date}
              aria-label={name(d.date, { weekday: "long", day: "numeric", month: "long" })}
              onClick={() => setDate(d.date)}
              className={cn(
                "mx-auto grid size-9 place-items-center rounded-full text-sm font-medium tabular-nums transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none disabled:font-normal disabled:text-muted-foreground/50",
                date === d.date ? "bg-brand-blue text-white" : "text-brand-navy-deep enabled:hover:bg-white",
                date !== d.date && d.date === today && "ring-1 ring-brand-blue",
              )}
            >
              {d.day}
            </button>
          ) : (
            <span key={d.date} />
          ),
        )}
      </div>
      {error ? <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">{error}</p> : null}
    </fieldset>
  );
}
