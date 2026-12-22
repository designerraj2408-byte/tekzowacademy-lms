import "server-only";

import { createClient } from "@/lib/supabase/server";

const ORDER_SELECT =
  "id, order_number, status, currency, subtotal_minor, discount_minor, total_minor, provider, paid_at, created_at, coupons(code), order_items(id, course_id, title, unit_price_minor, access_type, validity_days), payments(provider_payment_id, status, method, amount_minor, created_at), refunds(amount_minor, reason, created_at)";

/** The signed-in student's orders (RLS: own only). */
export async function getMyOrders() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Failed to load orders: ${error.message}`);
  return data ?? [];
}

/** One order (RLS: own, or admin). */
export async function getOrder(orderId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(`${ORDER_SELECT}, student_id, profiles(full_name, phone)`)
    .eq("id", orderId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load order: ${error.message}`);
  return data;
}

export const ORDERS_PAGE_SIZE = 25;

export async function listOrdersAdmin(f: { status?: string; q?: string; page: number }) {
  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select("id, order_number, status, total_minor, currency, provider, created_at, paid_at, profiles(full_name), order_items(title)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((f.page - 1) * ORDERS_PAGE_SIZE, f.page * ORDERS_PAGE_SIZE - 1);
  if (f.status) query = query.eq("status", f.status as "paid");
  if (f.q) query = query.ilike("order_number", `%${f.q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`);
  const { data, error, count } = await query;
  if (error) throw new Error(`Failed to load orders: ${error.message}`);
  return { rows: data ?? [], total: count ?? 0 };
}

export async function listCoupons() {
  const supabase = await createClient();
  const [{ data, error }, redemptions, courses] = await Promise.all([
    supabase.from("coupons").select("*, courses(title)").order("created_at", { ascending: false }),
    supabase.from("orders").select("coupon_id").in("status", ["paid", "partially_refunded", "refunded"]).not("coupon_id", "is", null),
    supabase.from("courses").select("id, title").eq("status", "published").order("title"),
  ]);
  if (error) throw new Error(`Failed to load coupons: ${error.message}`);
  const used = new Map<string, number>();
  for (const r of redemptions.data ?? []) if (r.coupon_id) used.set(r.coupon_id, (used.get(r.coupon_id) ?? 0) + 1);
  const now = Date.now();
  return {
    coupons: (data ?? []).map((c) => ({ ...c, used: used.get(c.id) ?? 0, expired: Boolean(c.ends_at && new Date(c.ends_at).getTime() < now) })),
    courses: courses.data ?? [],
  };
}
