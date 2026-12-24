import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Award, BookOpen, ChevronRight, CircleHelp, CreditCard, FileText, Mail, MessageCircle, Phone, Ticket, Video } from "lucide-react";
import { PageBanner, Panel } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { Pill } from "@/features/admin/components/admin-parts";
import { getSiteSettings } from "@/features/settings/queries";
import { NewTicketForm } from "@/features/support/components/ticket-forms";
import { TICKET_STATUS } from "@/features/support/components/ticket-thread";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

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
      <PageBanner crumb="Support" title="Support" accent="Centre" description="We're here to help. Find answers, raise a ticket or talk to our team." art="/brand/art/support-agent.webp" aside={<Image src="/brand/art/support.webp" alt="" width={900} height={600} sizes="272px" className="animate-float w-full" />} />
      <ul className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: Ticket, title: "Raise a Ticket", text: "Get help with a specific issue", href: "#new-ticket", tone: "bg-gradient-to-br from-[#0a5cf5] to-[#0090ff]" },
          { icon: MessageCircle, title: "WhatsApp", text: "Chat with our team", href: `https://wa.me/${c.whatsapp}`, tone: "bg-gradient-to-br from-[#0b7a4b] to-[#128a58]" },
          { icon: CircleHelp, title: "FAQs", text: "Find answers to common questions", href: "/help#faq", tone: "bg-gradient-to-br from-[#6236d9] to-[#7a4bea]" },
          { icon: BookOpen, title: "Help Guides", text: "Step-by-step help articles", href: "/help", tone: "bg-gradient-to-br from-[#a8540a] to-[#b65f0c]" },
        ].map((x) => (
          <li key={x.title}>
            <Link href={x.href as never} {...(x.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={cn("group hover-lift flex h-full items-center gap-4 rounded-2xl p-5 text-white shadow-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none", x.tone)}>
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white/20"><x.icon className="size-6" strokeWidth={1.75} aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{x.title}</span>
                <span className="block text-xs text-white">{x.text}</span>
              </span>
              <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 gap-6">
          <Panel title="My Support Tickets" bodyClassName="p-0 pt-3">
            {!tickets?.length ? (
              <p className="px-5 pb-5 text-sm text-muted-foreground">No tickets yet.</p>
            ) : (
              <>
              <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1fr)_7rem_7.5rem_4rem] gap-4 bg-[#e6f1ff] px-5 py-3 text-[0.8125rem] font-semibold text-brand-navy-deep sm:grid"><span>Subject</span><span>Updated</span><span>Status</span><span className="text-center">Action</span></div>
              <ul className="divide-y">
                {tickets.map((t) => (
                  <li key={t.id}>
                    <Link href={`/student/support/${t.id}`} className="grid items-center gap-x-4 gap-y-2 px-5 py-4 transition-colors hover:bg-accent/50 sm:grid-cols-[minmax(0,1fr)_7rem_7.5rem_4rem]">
                      <span className="min-w-0"><span className="block text-xs text-muted-foreground">#{t.ticket_number}</span><span className="font-semibold text-brand-navy-deep">{t.subject}</span></span>
                      <span className="text-xs text-muted-foreground">{dt.format(new Date(t.updated_at))}</span>
                      <span><Pill tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</Pill></span>
                      <span className="hidden rounded-lg border border-brand-blue/40 py-1.5 text-center text-xs font-semibold text-brand-blue-deep sm:block">View</span>
                    </Link>
                  </li>
                ))}
              </ul>
              </>
            )}
          </Panel>
          <div id="new-ticket" className="scroll-mt-24">
            <Panel title="Raise a Ticket" description="Tell us what's wrong and we'll reply here."><NewTicketForm /></Panel>
          </div>
        </div>
        <aside className="grid gap-5">
          <Panel title="Popular Help Topics">
            <ul className="grid gap-1">
              {[
                { icon: Video, label: "Live classes", href: "/student/live-classes" },
                { icon: FileText, label: "Assignments", href: "/student/assignments" },
                { icon: Award, label: "Certificates", href: "/student/certificates" },
                { icon: CreditCard, label: "Orders and invoices", href: "/student/plans" },
              ].map((t) => (
                <li key={t.label}>
                  <Link href={t.href as never} className="flex items-center gap-3 rounded-lg p-2 text-sm font-medium hover:bg-accent"><t.icon className="size-4 text-brand-blue" aria-hidden="true" /><span className="flex-1">{t.label}</span><ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" /></Link>
                </li>
              ))}
            </ul>
          </Panel>
          <section className="bg-brand-gradient rounded-2xl p-5 text-white">
            <h2 className="font-bold">Need More Help?</h2>
            <p className="mt-1 text-sm text-white/90">Call or email our team.</p>
            <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="mt-4 flex items-center gap-2 text-sm font-medium hover:underline"><Phone className="size-4" aria-hidden="true" />{c.phone}</a>
            <a href={`mailto:${c.email}`} className="mt-2 flex items-center gap-2 text-sm font-medium break-all hover:underline"><Mail className="size-4 shrink-0" aria-hidden="true" />{c.email}</a>
          </section>
        </aside>
      </div>
    </>
  );
}
