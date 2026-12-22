import "server-only";

import { publicEnv } from "@/lib/env";
import { emailForUser, emailLayout, sendEmail } from "@/lib/email";
import { log } from "@/lib/log";
import { formatMoney } from "@/lib/money";
import { capturePayment, fetchRazorpayPayment } from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";

/** Shared by the client callback and the webhook. Re-reads the payment from Razorpay. */
export async function settlePayment(orderId: string, paymentId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = createAdminClient();
  try {
    let payment = await fetchRazorpayPayment(paymentId);
    const { data: order } = await db.from("orders").select("id, order_number, student_id, provider_order_id, total_minor, currency").eq("id", orderId).single();
    if (!order || payment.order_id !== order.provider_order_id) return { ok: false, error: "Payment does not match the order." };
    if (payment.status === "authorized") payment = await capturePayment(paymentId, order.total_minor, order.currency);
    if (payment.status !== "captured") return { ok: false, error: "The payment hasn't completed yet." };
    const { data: fresh, error } = await db.rpc("fulfill_order", {
      _order_id: order.id,
      _provider_payment_id: payment.id,
      _amount_minor: payment.amount,
      _method: payment.method,
    });
    if (error) {
      log.error("payment.fulfil_failed", { orderId: order.id, code: error.code });
      return { ok: false, error: "Payment received but enrolment failed. Our team has been alerted." };
    }
    if (fresh) void sendReceipt(order.student_id, order.order_number, order.total_minor, order.currency);
    return { ok: true };
  } catch (e) {
    log.error("payment.settle_error", { orderId, error: e instanceof Error ? e.message : String(e) });
    return { ok: false, error: "We couldn't confirm the payment yet. It will update automatically shortly." };
  }
}

async function sendReceipt(studentId: string, orderNumber: string, total: number, currency: string) {
  const to = await emailForUser(studentId);
  if (!to) return;
  await sendEmail(
    to,
    `Payment received – ${orderNumber}`,
    emailLayout(
      "Thank you for your purchase",
      [`We've received ${formatMoney(total, currency)} for order ${orderNumber}.`, "Your course is ready in My Courses."],
      { label: "Start learning", url: `${publicEnv().NEXT_PUBLIC_SITE_URL}/student/courses` },
    ),
  );
}

