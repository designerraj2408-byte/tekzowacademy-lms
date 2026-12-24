import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2 } from "lucide-react";
import { PageBanner } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { buttonVariants } from "@/components/ui/button";
import { Pill } from "@/features/admin/components/admin-parts";
import { getMyOrders } from "@/features/commerce/queries";
import { STATUS_LABEL } from "@/features/commerce/status";
import { requirePortal } from "@/lib/auth/session";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "My Plans" };


export default function PlansPage({ searchParams }: PageProps<"/student/plans">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Plans searchParams={searchParams} />
    </Suspense>
  );
}

async function Plans({ searchParams }: { searchParams: PageProps<"/student/plans">["searchParams"] }) {
  const access = await requirePortal("student", "/student/plans");
  if (!access.ok) return null;
  const sp = await searchParams;
  const paid = typeof sp.paid === "string" ? sp.paid.slice(0, 20) : null;
  const orders = await getMyOrders();
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });

  return (
    <>
      <PageBanner crumb="Orders & invoices" title="Orders &" accent="Invoices" art="/brand/art/certificate.webp" artKind="object" description="Your purchases, payment status and invoices." />
      {paid ? (
        <div role="status" className="mb-5 flex items-start gap-3 rounded-xl border border-success/30 bg-success/10 p-4 text-sm">
          <CheckCircle2 className="mt-0.5 size-5 text-success" aria-hidden="true" />
          <div>
            <p className="font-semibold">Payment successful — order {paid}</p>
            <p className="text-muted-foreground">Your course is ready. <Link href="/student/courses" className="font-medium text-brand-blue-deep hover:underline">Go to My Courses</Link></p>
          </div>
        </div>
      ) : null}
      {orders.length === 0 ? (
        <EmptyState art="generic" title="No purchases yet" description="Courses you buy will appear here with their invoices." action={<Link href="/courses" className={cn(buttonVariants(), "h-9 px-4")}>Browse courses</Link>} />
      ) : (
        <ul className="grid gap-3">
          {orders.map((o) => {
            const st = STATUS_LABEL[o.status] ?? STATUS_LABEL.created;
            return (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-4 surface p-5">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{o.order_number}</span>·<span>{dt.format(new Date(o.paid_at ?? o.created_at))}</span>
                    <Pill tone={st.tone}>{st.label}</Pill>
                  </p>
                  <p className="mt-1 truncate font-semibold">{o.order_items.map((i) => i.title).join(", ")}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.order_items[0]?.access_type === "fixed_validity" ? `${o.order_items[0].validity_days} days access` : "Lifetime access"}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-semibold tabular-nums">{formatMoney(o.total_minor, o.currency)}</span>
                  {o.status !== "created" && o.status !== "failed" ? (
                    <Link href={`/student/plans/${o.id}`} className={cn(buttonVariants({ variant: "outline" }), "h-9 px-3")}>
                      Invoice
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
