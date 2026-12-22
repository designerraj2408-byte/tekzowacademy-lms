"use client";

import { useActionState } from "react";
import { CheckboxField, FormFooter, SaveButton, TextAreaField, TextField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { refundOrderAction } from "../admin-actions";

export function RefundForm({ orderId, maxRupees, hasRazorpayPayment }: { orderId: string; maxRupees: string; hasRazorpayPayment: boolean }) {
  const [state, action] = useActionState(refundOrderAction, IDLE);
  return (
    <form
      action={action}
      className="grid gap-3"
      onSubmit={(e) => {
        if (!window.confirm("Issue this refund? This can't be undone.")) e.preventDefault();
      }}
    >
      <input type="hidden" name="orderId" value={orderId} />
      <TextField label="Amount (₹)" name="amount" state={state} required inputMode="decimal" defaultValue={maxRupees} hint={`Up to ₹${maxRupees}`} />
      <TextAreaField label="Reason" name="reason" state={state} required maxLength={500} rows={2} />
      <CheckboxField label="Refund through Razorpay" name="viaRazorpay" defaultChecked={hasRazorpayPayment} hint="Untick to only record a refund you made another way." />
      <CheckboxField label="End course access" name="revoke" defaultChecked hint="The student loses access to the course(s) in this order." />
      <FormFooter state={state}>
        <SaveButton>Issue refund</SaveButton>
      </FormFooter>
    </form>
  );
}
