"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/features/auth/components/form-parts";
import { cn } from "@/lib/utils";
import type { ActionState } from "../schemas";

const control =
  "w-full rounded-[10px] border border-input bg-card px-3 text-sm shadow-card outline-none transition-colors placeholder:text-muted-foreground hover:border-[#c9d3e1] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 aria-invalid:border-destructive disabled:opacity-60";

type Base = { label: string; name: string; hint?: string; state?: ActionState; className?: string };

function Wrap({ id, label, hint, error, className, children }: { id: string; label: string; hint?: string; error?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function useField(name: string, state?: ActionState) {
  const id = useId();
  const error = state?.fieldErrors?.[name]?.[0];
  return {
    id,
    error,
    aria: { "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-err` : `${id}-hint` },
  };
}

export function TextField({ label, name, hint, state, className, ...rest }: Base & Omit<ComponentProps<"input">, "name">) {
  const f = useField(name, state);
  return (
    <Wrap id={f.id} label={label} hint={hint} error={f.error} className={className}>
      <input id={f.id} name={name} className={cn(control, "h-10")} {...f.aria} {...rest} />
    </Wrap>
  );
}

export function TextAreaField({ label, name, hint, state, className, ...rest }: Base & Omit<ComponentProps<"textarea">, "name">) {
  const f = useField(name, state);
  return (
    <Wrap id={f.id} label={label} hint={hint} error={f.error} className={className}>
      <textarea id={f.id} name={name} className={cn(control, "py-2")} rows={4} {...f.aria} {...rest} />
    </Wrap>
  );
}

export function SelectField({
  label,
  name,
  hint,
  state,
  className,
  options,
  ...rest
}: Base & { options: readonly { value: string; label: string }[] } & Omit<ComponentProps<"select">, "name">) {
  const f = useField(name, state);
  return (
    <Wrap id={f.id} label={label} hint={hint} error={f.error} className={className}>
      <select id={f.id} name={name} className={cn(control, "h-10")} {...f.aria} {...rest}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrap>
  );
}

export function CheckboxField({ label, name, hint, defaultChecked }: { label: string; name: string; hint?: string; defaultChecked?: boolean }) {
  const id = useId();
  return (
    <div className="flex items-start gap-2.5">
      <input id={id} type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 size-4 accent-brand-blue-deep" />
      <div className="grid gap-0.5">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
    </div>
  );
}

export function SaveButton({ children = "Save", className }: { children?: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} aria-busy={pending} className={cn("h-10 px-5", className)}>
      {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
      {children}
    </Button>
  );
}

export function FormFooter({ state, children }: { state: ActionState; children?: ReactNode }) {
  return (
    <div className="grid gap-3">
      <FormMessage status={state.status} message={state.message} />
      <div className="flex flex-wrap items-center gap-3">{children ?? <SaveButton />}</div>
    </div>
  );
}

export function Card({ title, description, children, actions }: { title: string; description?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="surface grid gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{title}</h2>
          {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
