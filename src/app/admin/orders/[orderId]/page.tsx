import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { Invoice } from "@/features/commerce/components/invoice";
import { RefundForm } from "@/features/commerce/components/refund-form";
import { getOrder } from "@/features/commerce/queries";
import { getSiteSettings } from "@/features/settings/queries";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Order" };

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[orderId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminOrder params={params} />
    </Suspense>
  );
}

async function AdminOrder({ params }: { params: PageProps<"/admin/orders/[orderId]">["params"] }) {
  const { orderId } = await params;
  const access = await requirePortal("admin", `/admin/orders/${orderId}`);
  if (!access.ok) return null;
  if (!z.uuid().safeParse(orderId).success) notFound();
  const [order, settings] = await Promise.all([getOrder(orderId), getSiteSettings()]);
  if (!order) notFound();
  const refunded = order.refunds.reduce((s, r) => s + r.amount_minor, 0);
  const refundable = order.total_minor - refunded;
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

  return (
    <div className="grid gap-6">
      <Link href="/admin/orders" className="text-sm text-brand-blue-deep hover:underline">← All orders</Link>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Invoice order={order} contact={settings.contact} />
        <div className="grid content-start gap-4">
          <Card title="Payments">
            {order.payments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payment recorded.</p>
            ) : (
              <ul className="grid gap-2 text-sm">
                {order.payments.map((p) => (
                  <li key={p.provider_payment_id ?? p.created_at}>
                    <span className="font-medium">{p.status}</span> · {formatMoney(p.amount_minor, order.currency)} · {p.method ?? "—"}
                    <span className="block text-xs text-muted-foreground">{p.provider_payment_id} · {dt.format(new Date(p.created_at))}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          {order.refunds.length ? (
            <Card title="Refunds">
              <ul className="grid gap-2 text-sm">
                {order.refunds.map((r) => (
                  <li key={r.created_at}>
                    {formatMoney(r.amount_minor, order.currency)} · {r.reason}
                    <span className="block text-xs text-muted-foreground">{dt.format(new Date(r.created_at))}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
          {(order.status === "paid" || order.status === "partially_refunded") && refundable > 0 ? (
            <Card title="Refund" description="Follow your refund policy. Razorpay returns money to the original method in 5–7 working days.">
              <RefundForm orderId={order.id} maxRupees={(refundable / 100).toFixed(2)} hasRazorpayPayment={order.payments.some((p) => p.status === "captured" && p.provider_payment_id)} />
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
