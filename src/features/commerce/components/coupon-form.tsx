"use client";

import { useActionState } from "react";
import { CheckboxField, FormFooter, SelectField, TextField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { saveCouponAction } from "../admin-actions";

type Coupon = {
  id: string; code: string; description: string; discount_type: "percent" | "fixed"; discount_value: number;
  max_discount_minor: number | null; min_order_minor: number; course_id: string | null; starts_at: string | null;
  ends_at: string | null; max_redemptions: number | null; per_user_limit: number; is_active: boolean;
};

const rupees = (m: number | null | undefined) => (m == null ? "" : String(m / 100));
const local = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 5.5 * 3600_000);
  return d.toISOString().slice(0, 16);
};

export function CouponForm({ coupon, courses }: { coupon?: Coupon; courses: { id: string; title: string }[] }) {
  const [state, action] = useActionState(saveCouponAction, IDLE);
  return (
    <form action={action} className="grid gap-3" key={coupon ? coupon.id : state.status === "success" ? state.message : "new"}>
      {coupon ? <input type="hidden" name="couponId" value={coupon.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField label="Code" name="code" state={state} required maxLength={32} defaultValue={coupon?.code} className="uppercase" />
        <SelectField label="Type" name="discountType" state={state} defaultValue={coupon?.discount_type ?? "percent"} options={[{ value: "percent", label: "Percent off" }, { value: "fixed", label: "Fixed amount (₹)" }]} />
        <TextField label="Value" name="discountValue" state={state} required inputMode="decimal" defaultValue={coupon ? (coupon.discount_type === "percent" ? String(coupon.discount_value) : rupees(coupon.discount_value)) : ""} hint="e.g. 10 (%) or 500 (₹)" />
      </div>
      <TextField label="Description (internal)" name="description" state={state} maxLength={200} defaultValue={coupon?.description} />
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField label="Max discount (₹)" name="maxDiscount" state={state} inputMode="decimal" defaultValue={rupees(coupon?.max_discount_minor)} hint="Optional cap for % coupons" />
        <TextField label="Minimum order (₹)" name="minOrder" state={state} inputMode="decimal" defaultValue={coupon?.min_order_minor ? rupees(coupon.min_order_minor) : ""} />
        <SelectField label="Course" name="courseId" state={state} defaultValue={coupon?.course_id ?? ""} options={[{ value: "", label: "All courses" }, ...courses.map((c) => ({ value: c.id, label: c.title }))]} />
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <TextField label="Starts (IST)" name="startsAt" type="datetime-local" state={state} defaultValue={local(coupon?.starts_at ?? null)} />
        <TextField label="Ends (IST)" name="endsAt" type="datetime-local" state={state} defaultValue={local(coupon?.ends_at ?? null)} />
        <TextField label="Total uses" name="maxRedemptions" state={state} inputMode="numeric" defaultValue={coupon?.max_redemptions?.toString() ?? ""} hint="Blank = unlimited" />
        <TextField label="Uses per student" name="perUserLimit" state={state} inputMode="numeric" defaultValue={String(coupon?.per_user_limit ?? 1)} />
      </div>
      <CheckboxField label="Active" name="isActive" defaultChecked={coupon?.is_active ?? true} />
      <FormFooter state={state} />
    </form>
  );
}
