import type { Metadata } from "next";
import Link from "next/link";
import { BadgePercent, CalendarClock, Receipt } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pricing",
  description: "How course pricing, access and coupons work at Tekzow Academy.",
  alternates: { canonical: "/pricing" },
};

const POINTS = [
  { icon: Receipt, title: "Priced per course", body: "Each course page shows its current price before you enrol. You pay only for the courses you choose." },
  { icon: CalendarClock, title: "Clear access period", body: "Every course states whether access is lifetime or for a fixed number of days." },
  { icon: BadgePercent, title: "Coupons at checkout", body: "If you have a valid coupon code, apply it at checkout to see the discounted amount before paying." },
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Pricing</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Simple, transparent course pricing. Browse the catalogue to see each course&rsquo;s price.
      </p>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {POINTS.map((p) => (
          <div key={p.title} className="rounded-xl border bg-card p-6">
            <p.icon className="size-6 text-brand-blue-deep" aria-hidden="true" />
            <h2 className="mt-3 font-semibold">{p.title}</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">{p.body}</p>
          </div>
        ))}
      </div>
      <Link href="/courses" className={cn(buttonVariants({ size: "lg" }), "mt-10 h-11 px-5")}>
        Browse courses
      </Link>
    </div>
  );
}
