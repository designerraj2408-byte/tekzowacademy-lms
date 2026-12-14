"use client";

import { useActionState, useState } from "react";
import { savePricingAction } from "../actions";
import { IDLE, minorToRupeesInput } from "../schemas";
import { FormFooter, SelectField, TextField } from "./form-kit";

type Pricing = { price_minor: number; sale_price_minor: number | null; access_type: string; validity_days: number | null } | null;

export function PricingForm({ courseId, pricing, locked }: { courseId: string; pricing: Pricing; locked: boolean }) {
  const [state, action] = useActionState(savePricingAction, IDLE);
  const [access, setAccess] = useState(pricing?.access_type ?? "lifetime");
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="courseId" value={courseId} />
      <fieldset disabled={locked} className="grid gap-4 disabled:opacity-70">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Price (₹)" name="price" inputMode="decimal" state={state} defaultValue={minorToRupeesInput(pricing?.price_minor)} required hint="Enter 0 for a free course." />
          <TextField label="Sale price (₹, optional)" name="salePrice" inputMode="decimal" state={state} defaultValue={minorToRupeesInput(pricing?.sale_price_minor)} hint="Must not be higher than the price." />
          <SelectField
            label="Access"
            name="accessType"
            state={state}
            value={access}
            onChange={(e) => setAccess(e.target.value)}
            options={[
              { value: "lifetime", label: "Lifetime access" },
              { value: "fixed_validity", label: "Fixed number of days" },
            ]}
          />
          {access === "fixed_validity" ? (
            <TextField label="Access length (days)" name="validityDays" type="number" min={1} max={3650} state={state} defaultValue={pricing?.validity_days ?? ""} />
          ) : null}
        </div>
      </fieldset>
      {locked ? (
        <p className="text-sm text-muted-foreground">This course is published, so only an admin can change its price.</p>
      ) : (
        <FormFooter state={state} />
      )}
    </form>
  );
}
