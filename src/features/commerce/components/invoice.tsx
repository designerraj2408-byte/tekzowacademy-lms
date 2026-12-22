import Image from "next/image";
import { formatMoney } from "@/lib/money";
import type { getOrder } from "../queries";
import { PrintButton } from "./print-button";

type Order = NonNullable<Awaited<ReturnType<typeof getOrder>>>;

/** Printable receipt. Uses the browser's "Save as PDF" to download. */
export function Invoice({ order, contact }: { order: Order; contact: { phone?: string; email?: string; address?: string } }) {
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "long" });
  const refunded = order.refunds.reduce((s, r) => s + r.amount_minor, 0);
  const payment = order.payments.find((p) => p.status === "captured");
  return (
    <div className="grid gap-4">
      <div className="flex justify-end print:hidden">
        <PrintButton />
      </div>
      <article className="mx-auto w-full max-w-3xl rounded-xl border bg-white p-8 text-sm print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-6">
          <div>
            <Image src="/brand/logo.png" alt="Tekzow Academy" width={715} height={70} className="h-7 w-auto" />
            <p className="mt-3 text-muted-foreground">{contact.address}</p>
            <p className="text-muted-foreground">{contact.email} · {contact.phone}</p>
          </div>
          <div className="text-right">
            <h1 className="text-xl font-bold text-brand-navy">Receipt</h1>
            <p className="mt-1">{order.order_number}</p>
            <p className="text-muted-foreground">{dt.format(new Date(order.paid_at ?? order.created_at))}</p>
          </div>
        </header>
        <section className="grid gap-1 py-5">
          <p className="text-xs font-semibold text-muted-foreground uppercase">Billed to</p>
          <p className="font-medium">{order.profiles?.full_name || "Learner"}</p>
        </section>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground uppercase">
              <th className="py-2 font-semibold">Course</th>
              <th className="py-2 font-semibold">Access</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.order_items.map((i) => (
              <tr key={i.id} className="border-b">
                <td className="py-3">{i.title}</td>
                <td className="py-3">{i.access_type === "lifetime" ? "Lifetime" : `${i.validity_days} days`}</td>
                <td className="py-3 text-right tabular-nums">{formatMoney(i.unit_price_minor, order.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="ml-auto mt-4 grid w-full max-w-xs gap-1.5">
          <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatMoney(order.subtotal_minor, order.currency)}</dd></div>
          {order.discount_minor > 0 ? (
            <div className="flex justify-between"><dt>Discount{order.coupons?.code ? ` (${order.coupons.code})` : ""}</dt><dd className="tabular-nums">−{formatMoney(order.discount_minor, order.currency)}</dd></div>
          ) : null}
          <div className="flex justify-between border-t pt-1.5 font-semibold"><dt>Total paid</dt><dd className="tabular-nums">{formatMoney(order.total_minor, order.currency)}</dd></div>
          {refunded > 0 ? (
            <div className="flex justify-between text-muted-foreground"><dt>Refunded</dt><dd className="tabular-nums">−{formatMoney(refunded, order.currency)}</dd></div>
          ) : null}
        </dl>
        <footer className="mt-8 border-t pt-4 text-xs text-muted-foreground">
          {payment ? <p>Paid via Razorpay{payment.method ? ` (${payment.method})` : ""} · Payment ID {payment.provider_payment_id}</p> : order.provider === "free" ? <p>No payment required (coupon).</p> : null}
          <p className="mt-1">This is a computer-generated receipt.</p>
        </footer>
      </article>
    </div>
  );
}
