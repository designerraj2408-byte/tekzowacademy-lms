import { Pill } from "@/features/admin/components/admin-parts";
import { InlineAction } from "@/features/admin/components/inline-action";
import { createClient } from "@/lib/supabase/server";
import { setTicketStatusAction } from "../actions";
import { ReplyForm } from "./ticket-forms";

export const TICKET_STATUS = {
  open: { label: "Open", tone: "warning" },
  answered: { label: "Answered", tone: "success" },
  closed: { label: "Closed", tone: "muted" },
} as const;

/** Full conversation for a ticket (RLS: owner or admin). Returns null if not visible. */
export async function TicketThread({ ticketId, staffView }: { ticketId: string; staffView: boolean }) {
  const supabase = await createClient();
  const [{ data: t }, { data: messages }] = await Promise.all([
    supabase.from("support_tickets").select("*, profiles(full_name)").eq("id", ticketId).maybeSingle(),
    supabase.from("support_messages").select("id, body, is_staff, created_at, profiles(full_name)").eq("ticket_id", ticketId).order("created_at"),
  ]);
  if (!t) return null;
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
  const st = TICKET_STATUS[t.status];
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">Ticket #{t.ticket_number} · {t.category}{staffView ? ` · ${t.profiles?.full_name || "Learner"}` : ""}</p>
          <h1 className="text-xl font-semibold">{t.subject}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Pill tone={st.tone}>{st.label}</Pill>
          <InlineAction action={setTicketStatusAction} fields={{ ticketId: t.id, status: t.status === "closed" ? "open" : "closed" }} label={t.status === "closed" ? "Reopen" : "Close ticket"} />
        </div>
      </div>
      <ol className="grid gap-3">
        {(messages ?? []).map((m) => (
          <li key={m.id} className={m.is_staff ? "rounded-xl border border-brand-cyan/40 bg-accent/40 p-4" : "rounded-xl border bg-card p-4"}>
            <p className="text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{m.is_staff ? "Tekzow Support" : m.profiles?.full_name || "Learner"}</span> · {dt.format(new Date(m.created_at))}
            </p>
            <p className="mt-1.5 text-sm whitespace-pre-wrap">{m.body}</p>
          </li>
        ))}
      </ol>
      {t.status !== "closed" ? <ReplyForm ticketId={t.id} /> : <p className="text-sm text-muted-foreground">This ticket is closed. Reopen it to reply.</p>}
    </div>
  );
}
