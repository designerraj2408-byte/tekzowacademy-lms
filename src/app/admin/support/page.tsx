import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { Pill, TableWrap, td, th } from "@/features/admin/components/admin-parts";
import { TICKET_STATUS } from "@/features/support/components/ticket-thread";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Support tickets" };

export default function AdminSupportPage({ searchParams }: PageProps<"/admin/support">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Tickets searchParams={searchParams} />
    </Suspense>
  );
}

async function Tickets({ searchParams }: { searchParams: PageProps<"/admin/support">["searchParams"] }) {
  const access = await requirePortal("admin", "/admin/support");
  if (!access.ok) return null;
  const sp = await searchParams;
  const status = sp.status === "answered" || sp.status === "closed" || sp.status === "all" ? sp.status : "open";
  const supabase = await createClient();
  let q = supabase.from("support_tickets").select("id, ticket_number, subject, category, status, updated_at, profiles(full_name)").order("updated_at", { ascending: false }).limit(200);
  if (status !== "all") q = q.eq("status", status);
  const { data } = await q;
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
  return (
    <>
      <PageHeader title="Support tickets" description="Questions from students. Replies are emailed to them when email is set up." />
      <nav aria-label="Ticket status" className="mb-4 flex flex-wrap gap-2">
        {(["open", "answered", "closed", "all"] as const).map((s) => (
          <Link key={s} href={s === "open" ? "/admin/support" : `/admin/support?status=${s}`} aria-current={status === s ? "page" : undefined} className={status === s ? "rounded-full border border-primary bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground" : "rounded-full border bg-white px-3 py-1.5 text-sm font-medium hover:bg-muted"}>
            {s[0].toUpperCase() + s.slice(1)}
          </Link>
        ))}
      </nav>
      {!data?.length ? (
        <EmptyState title="Nothing here" description="No tickets with this status." />
      ) : (
        <TableWrap label="Tickets">
          <thead><tr><th className={th}>#</th><th className={th}>Subject</th><th className={th}>Student</th><th className={th}>Topic</th><th className={th}>Status</th><th className={th}>Updated</th></tr></thead>
          <tbody>
            {data.map((t) => (
              <tr key={t.id}>
                <td className={td}>{t.ticket_number}</td>
                <td className={td}><Link href={`/admin/support/${t.id}`} className="font-medium text-brand-blue-deep hover:underline">{t.subject}</Link></td>
                <td className={td}>{t.profiles?.full_name || "—"}</td>
                <td className={td}>{t.category}</td>
                <td className={td}><Pill tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</Pill></td>
                <td className={`${td} whitespace-nowrap`}>{dt.format(new Date(t.updated_at))}</td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}
