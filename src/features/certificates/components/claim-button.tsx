"use client";

import { useActionState } from "react";
import { FormMessage } from "@/features/auth/components/form-parts";
import { SaveButton } from "@/features/teaching/components/form-kit";
import { IDLE } from "@/features/teaching/schemas";
import { claimCertificateAction } from "../actions";

export function ClaimCertificateButton({ courseId }: { courseId: string }) {
  const [state, action] = useActionState(claimCertificateAction, IDLE);
  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="courseId" value={courseId} />
      <SaveButton className="h-9 px-4">Get certificate</SaveButton>
      <FormMessage status={state.status} message={state.message} />
    </form>
  );
}
