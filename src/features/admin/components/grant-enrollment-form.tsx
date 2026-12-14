"use client";

import { useActionState } from "react";
import { FormFooter, SelectField, TextField } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { grantEnrollmentAction } from "../actions";

export function GrantEnrollmentForm({ userId, courses }: { userId: string; courses: { id: string; title: string; status: string }[] }) {
  const [state, action] = useActionState(grantEnrollmentAction, IDLE);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="userId" value={userId} />
      <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
        <SelectField
          label="Course"
          name="courseId"
          state={state}
          defaultValue=""
          options={[
            { value: "", label: "Choose a course…" },
            ...courses.map((c) => ({ value: c.id, label: c.status === "published" ? c.title : `${c.title} (${c.status.replace("_", " ")})` })),
          ]}
        />
        <TextField label="Access (days)" name="validityDays" state={state} inputMode="numeric" placeholder="Lifetime" hint="Empty = lifetime" />
      </div>
      <FormFooter state={state} />
    </form>
  );
}
