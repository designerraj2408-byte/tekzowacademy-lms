import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  IndianRupee,
  ShoppingCart,
  Target,
  UserCheck,
  Users,
} from "lucide-react";
import { PageHeader, StatCard } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { RangeNav } from "@/features/admin/components/admin-parts";
import { RANGE_LABEL, parseRange, rangeStart } from "@/features/admin/params";
import { getPlatformStats } from "@/features/admin/queries";
import { requirePortal } from "@/lib/auth/session";
import { requestNow } from "@/lib/time";
import { BarChart } from "@/features/admin/components/bar-chart";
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
  const [s, metrics, orders] = await Promise.all([
    getPlatformStats(from),
    supabase.rpc("admin_daily_metrics", { _days: 30 }),
    (() => {
      let q = supabase.from("orders").select("total_minor, status").in("status", ["paid", "partially_refunded"]);
      if (from) q = q.gte("paid_at", from);
      return q;
    })(),
  ]);
  const revenue = (orders.data ?? []).reduce((sum, o) => sum + o.total_minor, 0);
  const days = (metrics.data ?? []).map((m) => ({ ...m, label: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(m.day)) }));
  const period = RANGE_LABEL[range].toLowerCase();

  return (
    <>
      <PageHeader title="Platform overview" description="Live numbers for Tekzow Academy. Nothing here is estimated." />
      <RangeNav range={range} base="/admin/dashboard" />
      <section aria-label="Platform metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered users" value={s?.total_users ?? null} icon={Users} note={s ? `${s.teachers} teachers · ${s.deactivated} deactivated` : undefined} />
        <StatCard label="Active learners" value={s?.active_learners ?? null} icon={UserCheck} note={`Studied in the ${range === "all" ? "whole history" : period}`} />
        <StatCard label="New enrolments" value={s?.new_enrollments ?? null} icon={GraduationCap} note={range === "all" ? "All time" : period[0].toUpperCase() + period.slice(1)} />
        <StatCard label="Completion rate" value={s ? `${s.completion_rate}%` : null} icon={Target} note={s ? `Of ${s.active_enrollments} active enrolments in published courses` : undefined} />
        <StatCard label="Courses" value={s?.total_courses ?? null} icon={BookOpen} note={s ? `${s.published_courses} published` : undefined} />
        <StatCard label="Waiting for review" value={s?.in_review ?? null} icon={ClipboardCheck} note={s?.in_review ? "Open Course reviews" : "Nothing to review"} />
        <StatCard label="Revenue" value={orders.error ? null : formatMoney(revenue)} icon={IndianRupee} note={range === "all" ? "All time, paid orders" : `Paid orders, ${period}`} />
        <StatCard label="Orders" value={orders.error ? null : (orders.data ?? []).length} icon={ShoppingCart} note="Paid" />
      </section>
      {days.length ? (
        <section aria-label="Last 30 days" className="mt-6 grid gap-4 lg:grid-cols-3">
          <BarChart title="New users · 30 days" data={days.map((d) => ({ label: d.label, value: d.new_users }))} />
          <BarChart title="Enrolments · 30 days" data={days.map((d) => ({ label: d.label, value: d.enrollments }))} color="#1AC7FB" />
          <BarChart title="Revenue · 30 days" data={days.map((d) => ({ label: d.label, value: d.revenue_minor }))} format={(v) => formatMoney(v)} color="#111E46" />
        </section>
      ) : null}
      <section className="mt-6 flex flex-wrap gap-3 text-sm font-medium">
        <Link href="/admin/reports" className="text-brand-blue-deep hover:underline">
          Detailed reports
        </Link>
        <Link href="/admin/reviews" className="text-brand-blue-deep hover:underline">
          Course reviews
        </Link>
        <Link href="/admin/users" className="text-brand-blue-deep hover:underline">
          Manage users
        </Link>
      </section>
    </>
  );
}
