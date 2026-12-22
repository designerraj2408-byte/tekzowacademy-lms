import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { Pill } from "@/features/admin/components/admin-parts";
import { InlineAction } from "@/features/admin/components/inline-action";
import { deleteCouponAction } from "@/features/commerce/admin-actions";
import { CouponForm } from "@/features/commerce/components/coupon-form";
import { listCoupons } from "@/features/commerce/queries";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Coupons" };

export default function CouponsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Coupons />
    </Suspense>
  );
}

async function Coupons() {
  const access = await requirePortal("admin", "/admin/coupons");
  if (!access.ok) return null;
  const { coupons, courses } = await listCoupons();
  return (
    <>
      <PageHeader title="Coupons" description="Discount codes students can apply at checkout." />
      <div className="grid gap-4">
        <Card title="New coupon">
          <CouponForm courses={courses} />
        </Card>
        {coupons.map((c) => {
          const expired = c.expired;
          return (
            <details key={c.id} className="group rounded-xl border bg-card">
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold">{c.code}</span>
                  <span className="text-sm text-muted-foreground">
                    {c.discount_type === "percent" ? `${c.discount_value}% off` : `${formatMoney(c.discount_value)} off`}
                    {c.courses?.title ? ` · ${c.courses.title}` : " · all courses"}
                  </span>
                  {!c.is_active ? <Pill>Inactive</Pill> : expired ? <Pill tone="warning">Expired</Pill> : <Pill tone="success">Active</Pill>}
                </span>
                <span className="text-sm text-muted-foreground">
                  Used {c.used}{c.max_redemptions ? ` / ${c.max_redemptions}` : ""} · <span className="group-open:hidden">Edit</span><span className="hidden group-open:inline">Close</span>
                </span>
              </summary>
              <div className="grid gap-4 border-t px-5 py-4">
                <CouponForm coupon={c} courses={courses} />
                {c.used === 0 ? (
                  <div className="border-t pt-3">
                    <InlineAction action={deleteCouponAction} fields={{ couponId: c.id }} label="Delete coupon" variant="destructive" confirm={`Delete coupon ${c.code}?`} />
                  </div>
                ) : null}
              </div>
            </details>
          );
        })}
      </div>
    </>
  );
}
