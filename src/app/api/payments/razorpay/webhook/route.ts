import { NextResponse } from "next/server";
import { settlePayment } from "@/features/payments/settle";
import { log } from "@/lib/log";
import { razorpayConfig, verifyWebhookSignature } from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Razorpay webhook (Dashboard → Webhooks → URL: /api/payments/razorpay/webhook,
 * events: payment.captured, payment.failed, order.paid). Verifies the HMAC of
 * the raw body, records each event id once, then settles the order.
 */
export async function POST(req: Request) {
  const cfg = razorpayConfig();
  if (!cfg?.webhookSecret) return NextResponse.json({ error: "not configured" }, { status: 503 });

  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  if (!signature || !verifyWebhookSignature(raw, signature, cfg.webhookSecret)) {
    log.warn("webhook.bad_signature");
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  let event: {
    event?: string;
    payload?: { payment?: { entity?: { id: string; order_id: string } } };
  };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const eventId = req.headers.get("x-razorpay-event-id") ?? `${event.event}:${event.payload?.payment?.entity?.id}`;
  const db = createAdminClient();
  const { error: dupErr } = await db.from("payment_webhook_events").insert({ event_id: eventId.slice(0, 200), event: event.event ?? "unknown" });
  if (dupErr?.code === "23505") return NextResponse.json({ ok: true, duplicate: true });

  const payment = event.payload?.payment?.entity;
  if (!payment?.order_id) return NextResponse.json({ ok: true, ignored: true });
  const { data: order } = await db.from("orders").select("id").eq("provider_order_id", payment.order_id).maybeSingle();
  if (!order) return NextResponse.json({ ok: true, ignored: true });

  if (event.event === "payment.failed") {
    await db.rpc("mark_order_failed", { _order_id: order.id, _provider_payment_id: payment.id });
    return NextResponse.json({ ok: true });
  }
  if (event.event === "payment.captured" || event.event === "order.paid" || event.event === "payment.authorized") {
    const r = await settlePayment(order.id, payment.id);
    if (!r.ok) {
      // Let Razorpay retry: forget this event id.
      await db.from("payment_webhook_events").delete().eq("event_id", eventId.slice(0, 200));
      return NextResponse.json({ error: r.error }, { status: 500 });
    }
  }
  return NextResponse.json({ ok: true });
}
