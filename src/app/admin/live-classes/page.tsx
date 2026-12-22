import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { LocalTime } from "@/components/states/local-time";
import { EmptyState, PageLoading } from "@/components/states/states";
import { Pager, Pill, TableWrap, td, th } from "@/features/admin/components/admin-parts";
import { providerLabel } from "@/features/marketing/format";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { requestNow } from "@/lib/time";
import { Video } from "lucide-react";

export const metadata: Metadata = { title: "Live classes" };
const PAGE = 25;

export default function AdminLiveClassesPage({ searchParams }: PageProps<"/admin/live-classes">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <List searchParams={searchParams} />
    </Suspense>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/live-classes">["searchParams"] }) {
  const access = await requirePortal("admin", "/admin/live-classes");
  if (!access.ok) return null;
  const sp = await searchParams;
  const view = sp.view === "past" ? "past" : "upcoming";
  const page = Math.max(1, Math.min(1000, Number(sp.page) || 1));
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const nowIso = new Date(requestNow()).toISOString();
  const supabase = await createClient();
  let query = supabase
    .from("live_classes")
    .select("id, title, starts_at, ends_at, status, meeting_provider, recording_url, course_id, courses!inner(title)", { count: "exact" });
  query = view === "past" ? query.lt("ends_at", nowIso).order("starts_at", { ascending: false }) : query.gte("ends_at", nowIso).order("starts_at");
  if (q) query = query.ilike("title", `%${q.replace(/[%_\\]/g, "")}%`);
  const { data, count } = await query.range((page - 1) * PAGE, page * PAGE - 1);
  const rows = data ?? [];
  const ids = rows.map((r) => r.id);
  const { data: att } = ids.length ? await supabase.from("live_class_attendance").select("live_class_id").in("live_class_id", ids) : { data: [] };
  const attendance = new Map<string, number>();
  for (const a of att ?? []) attendance.set(a.live_class_id, (attendance.get(a.live_class_id) ?? 0) + 1);
  const href = (p: Record<string, string | number>) => `/admin/live-classes?${new URLSearchParams({ view, ...(q ? { q } : {}), ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) })}`;

  return (
    <>
      <PageHeader title="Live classes" description="Every scheduled session across all courses, with attendance." />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border bg-white p-1 text-sm">
          {(["upcoming", "past"] as const).map((v) => (
            <Link key={v} href={`/admin/live-classes?view=${v}`} aria-current={view === v ? "page" : undefined} className={`rounded-md px-3 py-1.5 font-medium capitalize ${view === v ? "bg-brand-navy text-white" : "text-muted-foreground hover:text-foreground"}`}>{v}</Link>
          ))}
        </div>
        <form className="flex gap-2" action="/admin/live-classes">
          <input type="hidden" name="view" value={view} />
          <input name="q" defaultValue={q} placeholder="Search by class title" aria-label="Search live classes" className="h-9 w-56 rounded-lg border bg-white px-3 text-sm" />
        </form>
      </div>
      {rows.length === 0 ? (
        <EmptyState art="live" icon={Video} title={view === "past" ? "No past classes" : "No upcoming classes"} description="Instructors schedule classes from their portal." />
      ) : (
        <>
          <TableWrap label="Live classes">
            <thead><tr><th className={th}>Class</th><th className={th}>Course</th><th className={th}>Starts</th><th className={th}>Status</th><th className={th}>Attended</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className={td}><p className="font-medium">{r.title}</p><p className="text-xs text-muted-foreground">{providerLabel(r.meeting_provider)}{r.recording_url ? " · Recording shared" : ""}</p></td>
                  <td className={td}><Link href={`/admin/courses/${r.course_id}`} className="hover:text-brand-blue">{r.courses.title}</Link></td>
                  <td className={td}><LocalTime iso={r.starts_at} /></td>
                  <td className={td}>{r.status === "cancelled" ? <Pill tone="destructive">Cancelled</Pill> : r.status === "completed" || view === "past" ? <Pill>Ended</Pill> : <Pill tone="info">Scheduled</Pill>}</td>
                  <td className={`${td} tabular-nums`}>{attendance.get(r.id) ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pager page={page} pageCount={Math.ceil((count ?? 0) / PAGE)} href={(p) => href({ page: p })} />
        </>
      )}
    </>
  );
}
