import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { Pill } from "@/features/admin/components/admin-parts";
import { getSiteSettings } from "@/features/settings/queries";
import { NewTicketForm } from "@/features/support/components/ticket-forms";
import { TICKET_STATUS } from "@/features/support/components/ticket-thread";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Support" };

export default function SupportPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Support />
    </Suspense>
  );
}

async function Support() {
  const access = await requirePortal("student", "/student/support");
  if (!access.ok) return null;
  const supabase = await createClient();
  const [{ data: tickets }, settings] = await Promise.all([
    supabase.from("support_tickets").select("id, ticket_number, subject, status, updated_at").eq("user_id", access.user.id).order("updated_at", { ascending: false }),
    getSiteSettings(),
  ]);
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });
  const c = settings.contact;
  return (
    <>
      <PageHeader title="Support" description="Ask us anything about your courses, payments or certificates." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="grid content-start gap-6">
          <Card title="New ticket">
            <NewTicketForm />
          </Card>
          <section aria-labelledby="tickets-title" className="grid gap-3">
            <h2 id="tickets-title" className="font-semibold">Your tickets</h2>
            {!tickets?.length ? (
              <p className="text-sm text-muted-foreground">No tickets yet.</p>
            ) : (
              <ul className="grid gap-2">
                {tickets.map((t) => (
                  <li key={t.id}>
                    <Link href={`/student/support/${t.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-4 hover:border-brand-cyan">
                      <span><span className="text-xs text-muted-foreground">#{t.ticket_number}</span> <span className="font-medium">{t.subject}</span></span>
                      <span className="flex items-center gap-2 text-xs text-muted-foreground">{dt.format(new Date(t.updated_at))}<Pill tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</Pill></span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <aside className="grid content-start gap-3 rounded-xl border bg-card p-5 text-sm">
          <h2 className="font-semibold">Other ways to reach us</h2>
          <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 hover:text-brand-blue-deep"><Phone className="size-4" aria-hidden="true" />{c.phone}</a>
          <a href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-brand-blue-deep"><MessageCircle className="size-4" aria-hidden="true" />WhatsApp</a>
          <a href={`mailto:${c.email}`} className="flex items-center gap-2 hover:text-brand-blue-deep"><Mail className="size-4" aria-hidden="true" />{c.email}</a>
        </aside>
      </div>
    </>
  );
}
