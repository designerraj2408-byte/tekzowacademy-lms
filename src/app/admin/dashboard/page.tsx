import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  IndianRupee,
  Target,
  UserCheck,
  Users,
} from "lucide-react";
import { HeroBanner, Panel, PanelLink, StatCard } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { buttonVariants } from "@/components/ui/button";
import { RangeNav } from "@/features/admin/components/admin-parts";
import { cn } from "@/lib/utils";
import { RANGE_LABEL, parseRange, rangeStart } from "@/features/admin/params";
import { getCourseReport, getPlatformStats } from "@/features/admin/queries";
import { requirePortal } from "@/lib/auth/session";
import { requestNow } from "@/lib/time";
import { BarChart } from "@/components/charts/bar-chart";
import { formatMoney } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

export default function AdminDashboardPage(props: PageProps<"/admin/dashboard">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminDashboard {...props} />
    </Suspense>
  );
}

async function AdminDashboard({ searchParams }: PageProps<"/admin/dashboard">) {
  const access = await requirePortal("admin", "/admin/dashboard");
  if (!access.ok) return null;
  const range = parseRange((await searchParams).range);
  const from = rangeStart(range, requestNow());
  const supabase = await createClient();
  const [s, metrics, orders, report, recentUsers] = await Promise.all([
    getPlatformStats(from),
    supabase.rpc("admin_daily_metrics", { _days: 30 }),
    (() => {
      let q = supabase.from("orders").select("total_minor, status").in("status", ["paid", "partially_refunded"]);
      if (from) q = q.gte("paid_at", from);
      return q;
    })(),
    getCourseReport(from).catch(() => []),
    supabase.rpc("admin_list_users", { _limit: 6, _offset: 0 }),
  ]);
  const revenue = (orders.data ?? []).reduce((sum, o) => sum + o.total_minor, 0);
  const days = (metrics.data ?? []).map((m) => ({ ...m, label: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(m.day)) }));
  const period = RANGE_LABEL[range].toLowerCase();
  const topCourses = [...report].sort((a, b) => b.active_enrollments - a.active_enrollments).slice(0, 5);
  const users = recentUsers.data ?? [];

  return (
    <div className="grid gap-6">
      <HeroBanner
        eyebrow="Admin workspace"
        title={<>Welcome back, {access.user.fullName.split(" ")[0] || "Admin"}!</>}
        description="Live numbers for Tekzow Academy. Nothing here is estimated."
        photo="/brand/dashboard/hero-admin.webp"
        actions={
          <>
            <Link href="/admin/reports" className={cn(buttonVariants({ variant: "brand", size: "lg" }), "shine")}>Open reports <ArrowRight aria-hidden="true" /></Link>
            <Link href="/admin/announcements" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "border-brand-navy/30 bg-white/70")}>Send announcement</Link>
          </>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-lg font-semibold text-foreground"><span className="h-5 w-1 rounded-full bg-brand-cyan" aria-hidden="true" />Platform metrics</h2>
        <div className="[&>nav]:mb-0"><RangeNav range={range} base="/admin/dashboard" /></div>
      </div>
      <section aria-label="Platform metrics" className="stagger grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard tone="blue" label="Total students" value={s ? Math.max(0, s.total_users - s.teachers) : null} icon={Users} note={s ? `${s.total_users} accounts · ${s.deactivated} deactivated` : undefined} href="/admin/users?role=student" />
        <StatCard tone="purple" label="Instructors" value={s?.teachers ?? null} icon={GraduationCap} href="/admin/users?role=teacher" />
        <StatCard tone="cyan" label="Courses" value={s?.total_courses ?? null} icon={BookOpen} note={s ? `${s.published_courses} published · ${s.in_review} in review` : undefined} href="/admin/courses" />
        <StatCard tone="green" label="Revenue" value={orders.error ? null : formatMoney(revenue)} icon={IndianRupee} note={`${(orders.data ?? []).length} paid orders · ${range === "all" ? "all time" : period}`} href="/admin/orders" />
        <StatCard tone="blue" label="Active enrolments" value={s?.active_enrollments ?? null} icon={GraduationCap} note={s ? `${s.new_enrollments} new · ${range === "all" ? "all time" : period}` : undefined} />
        <StatCard tone="cyan" label="Active learners" value={s?.active_learners ?? null} icon={UserCheck} note={`Studied in the ${range === "all" ? "whole history" : period}`} />
        <StatCard tone="green" label="Completion rate" value={s ? `${s.completion_rate}%` : null} icon={Target} note="Of active enrolments" />
        <StatCard tone="amber" label="Waiting for review" value={s?.in_review ?? null} icon={ClipboardCheck} note={s?.in_review ? "Open course reviews" : "Nothing to review"} href="/admin/reviews" />
      </section>

      {days.length ? (
        <div className="grid gap-6 xl:grid-cols-3">
          <Panel title="Revenue" description="Paid orders, last 30 days" className="xl:col-span-2">
            <BarChart bare title="Revenue per day" data={days.map((d) => ({ label: d.label, value: d.revenue_minor }))} format={(v) => formatMoney(v)} color="#111E46" />
          </Panel>
          <div className="grid gap-6">
            <Panel title="New students" description="Sign-ups, last 30 days">
              <BarChart bare title="New users per day" data={days.map((d) => ({ label: d.label, value: d.new_users }))} />
            </Panel>
            <Panel title="Enrolments" description="Last 30 days">
              <BarChart bare title="Enrolments per day" data={days.map((d) => ({ label: d.label, value: d.enrollments }))} color="#1AC7FB" />
            </Panel>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Course performance" description={`Top courses by active enrolments · ${range === "all" ? "all time" : period}`} action={<PanelLink href="/admin/reports">Reports</PanelLink>} className="xl:col-span-2" bodyClassName="p-0">
          {topCourses.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted-foreground">No course activity yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-xs text-muted-foreground">
                    <th className="px-5 py-2.5 font-medium">Course</th>
                    <th className="px-3 py-2.5 text-right font-medium">Enrolled</th>
                    <th className="px-3 py-2.5 font-medium">Avg. progress</th>
                    <th className="px-5 py-2.5 text-right font-medium">Completions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {topCourses.map((c) => (
                    <tr key={c.course_id} className="transition-colors hover:bg-muted/40">
                      <td className="max-w-0 px-5 py-3">
                        <Link href={`/admin/courses/${c.course_id}`} className="block truncate font-medium text-foreground hover:text-brand-blue-deep">{c.title}</Link>
                        <span className="block truncate text-xs text-muted-foreground">{c.instructors || "No instructor"}</span>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{c.active_enrollments}</td>
                      <td className="w-48 px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="animate-grow h-full rounded-full bg-gradient-to-r from-brand-blue-deep to-brand-cyan" style={{ width: `${Math.round(c.avg_progress)}%` }} /></div>
                          <span className="w-9 text-right text-xs tabular-nums">{Math.round(c.avg_progress)}%</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums">{c.completions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Recent registrations" action={<PanelLink href="/admin/users">All users</PanelLink>} bodyClassName="p-0">
          {users.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted-foreground">No users yet.</p>
          ) : (
            <ul className="divide-y">
              {users.map((u) => (
                <li key={u.id}>
                  <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-[11px] font-semibold text-brand-navy" aria-hidden="true">
                      {(u.full_name || u.email).split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{u.full_name || "—"}</p>
                      <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{new Date(u.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
