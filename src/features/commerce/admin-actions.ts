"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/features/teaching/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { log } from "@/lib/log";
import { canAccessPortal } from "@/lib/permissions/roles";
import { razorpayConfig, refundPayment } from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/* Admin-only commerce actions. Each re-checks the caller is an active admin;
 * coupon writes also pass admin RLS, refunds re-check in record_refund(). */

async function admin() {
  const u = await getCurrentUser();
  return u && u.status === "active" && canAccessPortal(u.roles, "admin") ? u : null;
}
const NOT_ADMIN: ActionState = { status: "error", message: "Only active admins can do this." };
const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");
const rupeesToMinor = z
  .string()
  .trim()
  .regex(/^\d{1,7}(\.\d{1,2})?$/, "Enter an amount like 499 or 499.50")
  .transform((v) => Math.round(Number(v) * 100));

function fieldFail(e: z.ZodError): ActionState {
  return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(e).fieldErrors as Record<string, string[]> };
}

// ------------------------------------------------------------------ refunds

export async function refundOrderAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await admin();
  if (!me) return NOT_ADMIN;
  const p = z
    .object({
      orderId: z.uuid(),
      amount: rupeesToMinor,
      reason: z.string().trim().min(3, "Add a short reason").max(500),
      revoke: z.boolean(),
      viaRazorpay: z.boolean(),
    })
    .safeParse({
      orderId: str(fd, "orderId"),
      amount: str(fd, "amount"),
      reason: str(fd, "reason"),
      revoke: fd.get("revoke") === "on",
      viaRazorpay: fd.get("viaRazorpay") === "on",
    });
  if (!p.success) return fieldFail(p.error);

  const db = createAdminClient();
  const { data: payment } = await db
    .from("payments")
    .select("provider_payment_id")
    .eq("order_id", p.data.orderId)
    .eq("status", "captured")
    .maybeSingle();

  let refundId: string | null = null;
  if (p.data.viaRazorpay) {
    if (!razorpayConfig() || !payment?.provider_payment_id) {
      return { status: "error", message: "No Razorpay payment to refund. Untick “Refund through Razorpay” to record a manual refund." };
    }
    try {
      const r = await refundPayment(payment.provider_payment_id, p.data.amount, { reason: p.data.reason.slice(0, 200) });
      refundId = r.id;
    } catch (e) {
      log.error("refund.razorpay_failed", { error: e instanceof Error ? e.message : String(e) });
      return { status: "error", message: "Razorpay rejected the refund. Check the amount and try again." };
    }
  }
  const { error } = await db.rpc("record_refund", {
    _admin_id: me.id,
    _order_id: p.data.orderId,
    _amount_minor: p.data.amount,
    _reason: p.data.reason,
    _revoke: p.data.revoke,
    _provider_refund_id: refundId,
  });
  if (error) {
    log.error("refund.record_failed", { code: error.code, refundId });
    return { status: "error", message: error.code === "P0001" ? error.message : "Couldn't record the refund." };
  }
  revalidatePath("/admin/orders", "layout");
  return { status: "success", message: refundId ? `Refunded through Razorpay (${refundId}).` : "Refund recorded." };
}

// ------------------------------------------------------------------ coupons

const couponSchema = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,32}$/, "3–32 letters, numbers, - or _"),
    description: z.string().trim().max(200),
    discountType: z.enum(["percent", "fixed"]),
    discountValue: z.string().trim().regex(/^\d+(\.\d{1,2})?$/, "Enter a number"),
    maxDiscount: z.string().trim().regex(/^(\d+(\.\d{1,2})?)?$/, "Enter an amount"),
    minOrder: z.string().trim().regex(/^(\d+(\.\d{1,2})?)?$/, "Enter an amount"),
    courseId: z.union([z.uuid(), z.literal("")]),
    startsAt: z.string().trim(),
    endsAt: z.string().trim(),
    maxRedemptions: z.string().trim().regex(/^(\d{1,7})?$/, "Whole number"),
    perUserLimit: z.string().trim().regex(/^\d{1,3}$/, "Whole number"),
    isActive: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.discountType === "percent" && (Number(v.discountValue) <= 0 || Number(v.discountValue) > 100))
      ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Percent must be 1–100" });
    if (v.endsAt && v.startsAt && new Date(v.endsAt) <= new Date(v.startsAt))
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "End must be after start" });
  });

function couponRow(fd: FormData) {
  return couponSchema.safeParse({
    code: str(fd, "code"),
    description: str(fd, "description"),
    discountType: str(fd, "discountType"),
    discountValue: str(fd, "discountValue"),
    maxDiscount: str(fd, "maxDiscount"),
    minOrder: str(fd, "minOrder"),
    courseId: str(fd, "courseId"),
    startsAt: str(fd, "startsAt"),
    endsAt: str(fd, "endsAt"),
    maxRedemptions: str(fd, "maxRedemptions"),
    perUserLimit: str(fd, "perUserLimit") || "1",
    isActive: fd.get("isActive") === "on",
  });
}

const minor = (v: string) => Math.round(Number(v) * 100);
const iso = (v: string) => (v ? new Date(`${v}:00+05:30`).toISOString() : null);

function toInsert(v: z.infer<typeof couponSchema>) {
  return {
    code: v.code,
    description: v.description,
    discount_type: v.discountType,
    discount_value: v.discountType === "percent" ? Math.round(Number(v.discountValue)) : minor(v.discountValue),
    max_discount_minor: v.maxDiscount ? minor(v.maxDiscount) : null,
    min_order_minor: v.minOrder ? minor(v.minOrder) : 0,
    course_id: v.courseId || null,
    starts_at: iso(v.startsAt),
    ends_at: iso(v.endsAt),
    max_redemptions: v.maxRedemptions ? Number(v.maxRedemptions) : null,
    per_user_limit: Number(v.perUserLimit),
    is_active: v.isActive,
  };
}

export async function saveCouponAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = couponRow(fd);
  if (!p.success) return fieldFail(p.error);
  const id = str(fd, "couponId");
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("coupons").update(toInsert(p.data)).eq("id", z.uuid().parse(id))
    : await supabase.from("coupons").insert(toInsert(p.data));
  if (error) return { status: "error", message: error.code === "23505" ? "That code already exists." : "Couldn't save the coupon." };
  revalidatePath("/admin/coupons");
  return { status: "success", message: id ? "Coupon updated." : `Coupon ${p.data.code} created.` };
}

export async function deleteCouponAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const id = z.uuid().safeParse(str(fd, "couponId"));
  if (!id.success) return { status: "error", message: "Invalid coupon." };
  const supabase = await createClient();
  const { error } = await supabase.from("coupons").delete().eq("id", id.data);
  if (error) return { status: "error", message: "Couldn't delete. Coupons used in orders can only be deactivated." };
  revalidatePath("/admin/coupons");
  return { status: "success", message: "Coupon deleted." };
}
