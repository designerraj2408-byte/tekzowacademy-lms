import type { Metadata } from "next";
import { Suspense } from "react";
import { BookOpen, GraduationCap, IndianRupee, ShoppingCart, Tags, Users } from "lucide-react";
import { PageHeader, StatCard } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminDashboard />
    </Suspense>
  );
}

async function AdminDashboard() {
  const access = await requirePortal("admin", "/admin/dashboard");
  if (!access.ok) return null;

  // Real counts, read through RLS as the signed-in admin.
  const supabase = await createClient();
  const [users, categories] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("categories").select("id", { count: "exact", head: true }),
  ]);

  return (
    <>
      <PageHeader title="Platform overview" description="Key numbers for Tekzow Academy." />
      <section aria-label="Platform metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Registered users" value={users.error ? null : (users.count ?? 0)} icon={Users} />
        <StatCard label="Categories" value={categories.error ? null : (categories.count ?? 0)} icon={Tags} />
        <StatCard label="Total courses" value={null} icon={BookOpen} note="Available with course authoring" />
        <StatCard label="Revenue" value={null} icon={IndianRupee} note="Available with payments" />
        <StatCard label="Orders" value={null} icon={ShoppingCart} />
        <StatCard label="Active learners" value={null} icon={GraduationCap} />
      </section>
    </>
  );
}
