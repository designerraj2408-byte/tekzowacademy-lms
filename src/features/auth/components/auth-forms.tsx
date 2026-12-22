"use client";

import Link from "next/link";
import { MailCheck } from "lucide-react";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import {
  forgotPasswordAction,
  resetPasswordAction,
  signInAction,
  signUpAction,
} from "@/features/auth/actions";
import { initialFormState } from "@/features/auth/schemas";
import { FormField, FormMessage, SubmitButton } from "./form-parts";

const PASSWORD_HINT = "At least 8 characters, including a letter and a number.";

const LINK_ERRORS: Record<string, string> = {
  link_invalid: "That link is invalid or has expired. Please try again.",
};

export function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const linkError = LINK_ERRORS[params.get("error") ?? ""];
  const [state, action, pending] = useActionState(signInAction, initialFormState);

  return (
    <form action={action} className="grid gap-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage
        status={state.status !== "idle" ? state.status : linkError ? "error" : "idle"}
        message={state.message ?? linkError}
      />
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <div className="grid gap-1.5">
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          errors={state.fieldErrors?.password}
        />
        <Link
          href="/forgot-password"
          className="justify-self-end text-xs font-medium text-brand-blue-deep hover:text-brand-navy"
        >
          Forgot password?
        </Link>
      </div>
      <SubmitButton pending={pending}>Log in</SubmitButton>
      <p className="text-center text-sm text-muted-foreground">
        New to Tekzow Academy?{" "}
        <Link
          href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
          className="font-medium text-brand-blue-deep hover:text-brand-navy"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const [state, action, pending] = useActionState(signUpAction, initialFormState);

  if (state.status === "success") {
    return (
      <div role="status" className="grid justify-items-center gap-4 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-accent text-brand-blue-deep ring-8 ring-accent/40">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <div>
          <p className="text-lg font-semibold text-foreground">Check your email</p>
          <p className="mt-1.5 text-sm text-muted-foreground">{state.message}</p>
        </div>
        <ol className="grid w-full gap-2 rounded-xl bg-muted/60 p-4 text-left text-sm text-muted-foreground">
          <li>1. Open the email from Tekzow Academy.</li>
          <li>2. Click <span className="font-medium text-foreground">Confirm your email</span>.</li>
          <li>3. You&apos;ll be signed in and taken to your dashboard.</li>
        </ol>
        <p className="text-xs text-muted-foreground">Can&apos;t find it? Check your spam folder.</p>
        <Link href="/login" className="text-sm font-medium text-brand-blue-deep hover:text-brand-navy">
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage status={state.status} message={state.message} />
      <FormField
        label="Full name"
        name="fullName"
        autoComplete="name"
        required
        defaultValue={state.values?.fullName}
        errors={state.fieldErrors?.fullName}
      />
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <FormField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint={PASSWORD_HINT}
        errors={state.fieldErrors?.password}
      />
      <FormField
        label="Confirm password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        errors={state.fieldErrors?.confirmPassword}
      />
      <SubmitButton pending={pending}>Create account</SubmitButton>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand-blue-deep hover:text-brand-navy">
          Log in
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, initialFormState);

  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage status={state.status} message={state.message} />
      {state.status !== "success" ? (
        <>
          <FormField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state.values?.email}
            errors={state.fieldErrors?.email}
          />
          <SubmitButton pending={pending}>Send reset link</SubmitButton>
        </>
      ) : null}
      <Link href="/login" className="text-center text-sm font-medium text-brand-blue-deep hover:text-brand-navy">
        Back to log in
      </Link>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(resetPasswordAction, initialFormState);

  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage status={state.status} message={state.message} />
      <FormField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint={PASSWORD_HINT}
        errors={state.fieldErrors?.password}
      />
      <FormField
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        errors={state.fieldErrors?.confirmPassword}
      />
      <SubmitButton pending={pending}>Update password</SubmitButton>
    </form>
  );
}
