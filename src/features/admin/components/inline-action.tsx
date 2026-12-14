"use client";

import { useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { ActionState } from "@/features/teaching/schemas";
import { IDLE } from "@/features/teaching/schemas";
import { cn } from "@/lib/utils";

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

/**
 * One-button form for a single admin action. Hidden fields carry the ids;
 * the server action validates them and the database re-checks permissions.
 */
export function InlineAction({
  action,
  fields,
  label,
  variant = "outline",
  confirm,
  className,
}: {
  action: Action;
  fields: Record<string, string>;
  label: string;
  variant?: "default" | "outline" | "destructive" | "ghost";
  /** Asks before submitting, for actions that are hard to undo. */
  confirm?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, IDLE);
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={cn("inline-grid gap-1", className)}
    >
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button type="submit" disabled={pending} aria-busy={pending} className={buttonVariants({ variant, size: "sm" })}>
        {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
        {label}
      </button>
      {state.status === "error" && state.message ? (
        <p role="alert" className="max-w-64 text-xs font-medium text-destructive">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
