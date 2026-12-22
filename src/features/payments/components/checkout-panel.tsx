"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LoaderCircle, ShieldCheck, TicketPercent } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { paymentFailedAction, previewCouponAction, startCheckoutAction, verifyPaymentAction, type Quote } from "../actions";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open(): void; on(event: "payment.failed", cb: (r: { error?: { metadata?: { payment_id?: string } } }) => void): void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Couldn't load the payment window. Check your connection."));
    document.body.appendChild(s);
  });
}

export function CheckoutPanel({ courseId, initial }: { courseId: string; initial: Quote }) {
  const router = useRouter();
  const [quote, setQuote] = useState(initial);
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [paying, setPaying] = useState(false);

  const applyCoupon = () =>
    start(async () => {
      setMessage(null);
      const r = await previewCouponAction({ courseId, coupon: code.trim() });
      if (!r.ok) {
        setMessage({ tone: "error", text: r.error });
        return;
      }
      setQuote(r.quote);
      setApplied(code.trim().toUpperCase() || null);
    });

  const removeCoupon = () => {
    setApplied(null);
    setCode("");
    setQuote(initial);
  };

  const pay = () =>
    start(async () => {
      setMessage(null);
      const r = await startCheckoutAction({ courseId, coupon: applied ?? undefined });
      if (r.kind === "error") {
        setMessage({ tone: "error", text: r.error });
        return;
      }
      if (r.kind === "done") {
        router.push(`/student/plans?paid=${encodeURIComponent(r.orderNumber)}`);
        return;
      }
      try {
        await loadCheckout();
      } catch (e) {
        setMessage({ tone: "error", text: (e as Error).message });
        return;
      }
      setPaying(true);
      const rzp = new window.Razorpay!({
        key: r.keyId,
        order_id: r.razorpayOrderId,
        amount: r.amount,
        currency: r.currency,
        name: "Tekzow Academy",
        description: r.courseTitle,
        image: `${window.location.origin}/brand/logo-mark.png`,
        prefill: { name: r.name, email: r.email },
        theme: { color: "#111E46" },
        modal: { ondismiss: () => setPaying(false) },
        handler: async (resp: RazorpayResponse) => {
          setMessage({ tone: "info", text: "Confirming your payment…" });
          const v = await verifyPaymentAction({
            orderId: r.orderId,
            razorpayOrderId: resp.razorpay_order_id,
            razorpayPaymentId: resp.razorpay_payment_id,
            razorpaySignature: resp.razorpay_signature,
          });
          setPaying(false);
          if (v.ok) router.push(`/student/plans?paid=${encodeURIComponent(v.orderNumber)}`);
          else setMessage({ tone: "error", text: v.error });
        },
      });
      rzp.on("payment.failed", (resp) => {
        void paymentFailedAction({ orderId: r.orderId, razorpayPaymentId: resp.error?.metadata?.payment_id });
        setMessage({ tone: "error", text: "The payment didn't go through. You can try again." });
      });
      rzp.open();
    });

  const busy = pending || paying;
  return (
    <div className="grid gap-5">
      <dl className="grid gap-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Course price</dt>
          <dd className="tabular-nums">{formatMoney(quote.subtotal, quote.currency)}</dd>
        </div>
        {quote.discount > 0 ? (
          <div className="flex justify-between text-success">
            <dt>Coupon {applied}</dt>
            <dd className="tabular-nums">−{formatMoney(quote.discount, quote.currency)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between border-t pt-2 text-base font-semibold">
          <dt>Total</dt>
          <dd className="tabular-nums">{formatMoney(quote.total, quote.currency)}</dd>
        </div>
      </dl>

      <div className="grid gap-2">
        <label htmlFor="coupon" className="flex items-center gap-1.5 text-sm font-medium">
          <TicketPercent className="size-4" aria-hidden="true" /> Coupon code
        </label>
        {applied ? (
          <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2 text-sm">
            <span className="font-medium">{applied} applied</span>
            <button type="button" onClick={removeCoupon} className="text-brand-blue-deep hover:underline">
              Remove
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              id="coupon"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              maxLength={32}
              autoComplete="off"
              className="h-10 min-w-0 flex-1 rounded-lg border bg-background px-3 text-sm uppercase outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <Button type="button" variant="outline" className="h-10 px-4" onClick={applyCoupon} disabled={busy || !code.trim()}>
              Apply
            </Button>
          </div>
        )}
      </div>

      {message ? (
        <p role={message.tone === "error" ? "alert" : "status"} className={message.tone === "error" ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {message.text}
        </p>
      ) : null}

      <Button type="button" onClick={pay} disabled={busy} className="h-11 text-base">
        {busy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
        {quote.total === 0 ? "Enrol now" : `Pay ${formatMoney(quote.total, quote.currency)}`}
      </Button>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="size-4" aria-hidden="true" /> Secure payment by Razorpay. UPI, cards, net banking and wallets.
      </p>
    </div>
  );
}
