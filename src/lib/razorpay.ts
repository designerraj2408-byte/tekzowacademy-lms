import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Minimal Razorpay REST client (Orders, Payments, Refunds). Keys come from
 * server-only env vars; only the public key id is ever sent to the browser.
 */
export function razorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret, webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? null };
}

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const cfg = razorpayConfig();
  if (!cfg) throw new Error("Razorpay is not configured");
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method,
    headers: {
      Authorization: `Basic ${Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: { description?: string } };
  if (!res.ok) throw new Error(`Razorpay ${method} ${path} failed: ${res.status} ${json.error?.description ?? ""}`);
  return json;
}

export type RazorpayOrder = { id: string; amount: number; currency: string; status: string };
export type RazorpayPayment = { id: string; order_id: string; amount: number; currency: string; status: string; method: string };

export function createRazorpayOrder(amount: number, currency: string, receipt: string, notes: Record<string, string>) {
  return call<RazorpayOrder>("POST", "/orders", { amount, currency, receipt, notes, payment_capture: 1 });
}

export function fetchRazorpayPayment(paymentId: string) {
  return call<RazorpayPayment>("GET", `/payments/${encodeURIComponent(paymentId)}`);
}

export function capturePayment(paymentId: string, amount: number, currency: string) {
  return call<RazorpayPayment>("POST", `/payments/${encodeURIComponent(paymentId)}/capture`, { amount, currency });
}

export function refundPayment(paymentId: string, amount: number, notes: Record<string, string>) {
  return call<{ id: string; status: string }>("POST", `/payments/${encodeURIComponent(paymentId)}/refund`, { amount, notes });
}

function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function signPayment(orderId: string, paymentId: string, secret: string) {
  return createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
}

/** Checkout callback signature: HMAC_SHA256(order_id|payment_id, key_secret). */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string, secret: string) {
  return safeEqualHex(signPayment(orderId, paymentId, secret), signature);
}

/** Webhook signature: HMAC_SHA256(raw body, webhook secret). */
export function verifyWebhookSignature(rawBody: string, signature: string, secret: string) {
  return safeEqualHex(createHmac("sha256", secret).update(rawBody).digest("hex"), signature);
}
