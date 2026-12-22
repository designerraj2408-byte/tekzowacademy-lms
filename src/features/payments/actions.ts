"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { log } from "@/lib/log";
import { createRazorpayOrder, razorpayConfig, verifyPaymentSignature } from "@/lib/razorpay";
import { settlePayment } from "./settle";
import { withinLimits, requestIp } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

/*
 * Checkout flow:
 * 1. startCheckoutAction: server prices the course (DB function quote_course),
 *    creates our order + a Razorpay order for exactly that amount.
 * 2. Browser opens Razorpay Checkout with the Razorpay order id.
 * 3. verifyPaymentAction: checks Razorpay's HMAC signature, re-fetches the
 *    payment from Razorpay and fulfils the order (idempotent, amount-checked).
 *    The webhook does the same in case the browser never comes back.
 */

const uuid = z.uuid();
const coupon = z.string().trim().max(32).regex(/^[A-Za-z0-9_-]*$/, "Invalid coupon code").optional();

async function student() {
  const u = await getCurrentUser();
  return u && u.status === "active" ? u : null;
}

function friendly(error: { code?: string; message: string } | null) {
  if (error?.code === "P0001") return error.message;
  return "Something went wrong. Please try again.";
}

export type Quote = { subtotal: number; discount: number; total: number; currency: string };

export async function previewCouponAction(input: { courseId: string; coupon?: string }): Promise<
  { ok: true; quote: Quote } | { ok: false; error: string }
> {
  const p = z.object({ courseId: uuid, coupon }).safeParse(input);
  if (!p.success) return { ok: false, error: "Invalid coupon code." };
  const user = await student();
  if (!user) return { ok: false, error: "Please log in again." };
  if (!(await withinLimits([{ scope: "coupon", subject: user.id, limit: 20, windowSeconds: 600 }]))) {
    return { ok: false, error: "Too many attempts. Please wait a few minutes." };
  }
  const { data, error } = await createAdminClient().rpc("quote_course", {
    _student_id: user.id,
    _course_id: p.data.courseId,
    _coupon_code: p.data.coupon || null,
  });
  const q = data?.[0];
  if (error || !q) return { ok: false, error: friendly(error) };
  return { ok: true, quote: { subtotal: q.subtotal_minor, discount: q.discount_minor, total: q.total_minor, currency: q.currency } };
}

export type CheckoutStart =
  | { kind: "done"; orderNumber: string }
  | {
      kind: "razorpay";
      keyId: string;
      orderId: string;
      razorpayOrderId: string;
      amount: number;
      currency: string;
      courseTitle: string;
      name: string;
      email: string;
    }
  | { kind: "error"; error: string };

export async function startCheckoutAction(input: { courseId: string; coupon?: string }): Promise<CheckoutStart> {
  const p = z.object({ courseId: uuid, coupon }).safeParse(input);
  if (!p.success) return { kind: "error", error: "Invalid request." };
  const user = await student();
  if (!user) return { kind: "error", error: "Please log in again." };
  const ip = await requestIp();
  if (!(await withinLimits([{ scope: "checkout", subject: user.id, limit: 10, windowSeconds: 600 }, { scope: "checkout-ip", subject: ip, limit: 30, windowSeconds: 600 }]))) {
    return { kind: "error", error: "Too many attempts. Please wait a few minutes." };
  }

  const db = createAdminClient();
  const { data: quote, error: qErr } = await db.rpc("quote_course", {
    _student_id: user.id,
    _course_id: p.data.courseId,
    _coupon_code: p.data.coupon || null,
  });
  if (qErr || !quote?.[0]) return { kind: "error", error: friendly(qErr) };
  const cfg = razorpayConfig();
  if (quote[0].total_minor > 0 && !cfg) {
    return { kind: "error", error: "Online payments aren't available yet. Please contact us to enrol." };
  }

  const { data: rows, error } = await db.rpc("create_course_order", {
    _student_id: user.id,
    _course_id: p.data.courseId,
    _coupon_code: p.data.coupon || null,
  });
  const order = rows?.[0];
  if (error || !order) return { kind: "error", error: friendly(error) };

  if (order.status === "paid") {
    revalidatePath("/student", "layout");
    return { kind: "done", orderNumber: order.order_number };
  }

  try {
    const rp = await createRazorpayOrder(order.total_minor, order.currency, order.order_number, {
      order_id: order.order_id,
      course_id: p.data.courseId,
    });
    const { error: upErr } = await db.from("orders").update({ provider_order_id: rp.id }).eq("id", order.order_id);
    if (upErr) throw new Error(upErr.message);
    return {
      kind: "razorpay",
      keyId: cfg!.keyId,
      orderId: order.order_id,
      razorpayOrderId: rp.id,
      amount: order.total_minor,
      currency: order.currency,
      courseTitle: quote[0].course_title,
      name: user.fullName,
      email: user.email,
    };
  } catch (e) {
    log.error("checkout.razorpay_order_failed", { error: e instanceof Error ? e.message : String(e) });
    await db.from("orders").update({ status: "cancelled" }).eq("id", order.order_id);
    return { kind: "error", error: "Couldn't start the payment. Please try again." };
  }
}

const verifySchema = z.object({
  orderId: uuid,
  razorpayOrderId: z.string().min(5).max(64),
  razorpayPaymentId: z.string().min(5).max(64),
  razorpaySignature: z.string().regex(/^[a-f0-9]{64}$/),
});

export async function verifyPaymentAction(input: z.input<typeof verifySchema>): Promise<{ ok: true; orderNumber: string } | { ok: false; error: string }> {
  const p = verifySchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Invalid payment response." };
  const user = await student();
  if (!user) return { ok: false, error: "Please log in again." };
  const cfg = razorpayConfig();
  if (!cfg) return { ok: false, error: "Payments are not configured." };

  const db = createAdminClient();
  const { data: order } = await db
    .from("orders")
    .select("id, order_number, student_id, provider_order_id, total_minor, currency, status")
    .eq("id", p.data.orderId)
    .maybeSingle();
  if (!order || order.student_id !== user.id || order.provider_order_id !== p.data.razorpayOrderId) {
    return { ok: false, error: "This payment doesn't match your order." };
  }
  if (!verifyPaymentSignature(p.data.razorpayOrderId, p.data.razorpayPaymentId, p.data.razorpaySignature, cfg.keySecret)) {
    log.warn("payment.bad_signature", { orderId: order.id });
    return { ok: false, error: "We couldn't verify this payment. If money was deducted, contact support." };
  }
  const result = await settlePayment(order.id, p.data.razorpayPaymentId);
  if (!result.ok) return result;
  revalidatePath("/student", "layout");
  return { ok: true, orderNumber: order.order_number };
}

export async function paymentFailedAction(input: { orderId: string; razorpayPaymentId?: string }) {
  const p = z.object({ orderId: uuid, razorpayPaymentId: z.string().max(64).optional() }).safeParse(input);
  if (!p.success) return;
  const user = await student();
  if (!user) return;
  const db = createAdminClient();
  const { data: order } = await db.from("orders").select("student_id").eq("id", p.data.orderId).maybeSingle();
  if (order?.student_id !== user.id) return;
  await db.rpc("mark_order_failed", { _order_id: p.data.orderId, _provider_payment_id: p.data.razorpayPaymentId ?? null });
}
