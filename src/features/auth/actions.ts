"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/validation/safe-redirect";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type FormState,
} from "./schemas";

function fieldErrors(error: z.ZodError) {
  return z.flattenError(error).fieldErrors as FormState["fieldErrors"];
}

function str(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

const GENERIC_ERROR = "Something went wrong. Please try again in a moment.";

export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { fullName: str(formData, "fullName"), email: str(formData, "email") };
  const parsed = registerSchema.safeParse({
    ...values,
    password: str(formData, "password"),
    confirmPassword: str(formData, "confirmPassword"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrors(parsed.error), values };
  }

  const next = safeRedirectPath(str(formData, "next"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // Only full_name is read by the DB trigger. Roles are NEVER taken from metadata.
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${publicEnv().NEXT_PUBLIC_SITE_URL}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    if (error.code === "weak_password") {
      return { status: "error", fieldErrors: { password: [error.message] }, values };
    }
    if (error.status === 429) {
      return { status: "error", message: "Too many attempts. Please wait a few minutes and try again.", values };
    }
    // Do not reveal whether an email is already registered.
    if (error.code !== "user_already_exists") {
      console.error("signUp failed", { code: error.code, status: error.status });
      return { status: "error", message: GENERIC_ERROR, values };
    }
  }

  return {
    status: "success",
    message: `If ${parsed.data.email} can be registered, we've sent a confirmation link to it. Open the link to activate your account.`,
  };
}

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: str(formData, "email") };
  const parsed = loginSchema.safeParse({ ...values, password: str(formData, "password") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrors(parsed.error), values };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        status: "error",
        message: "Please confirm your email address first. Check your inbox for the confirmation link.",
        values,
      };
    }
    if (error.status === 429) {
      return { status: "error", message: "Too many attempts. Please wait a few minutes and try again.", values };
    }
    return { status: "error", message: "Incorrect email or password.", values };
  }

  redirect(safeRedirectPath(str(formData, "next")));
}

export async function forgotPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: str(formData, "email") };
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrors(parsed.error), values };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${publicEnv().NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/reset-password`,
  });
  if (error?.status === 429) {
    return { status: "error", message: "Too many requests. Please wait a few minutes and try again.", values };
  }
  if (error) console.error("resetPasswordForEmail failed", { code: error.code, status: error.status });

  // Same answer whether or not the account exists.
  return {
    status: "success",
    message: "If an account exists for that email, we've sent a link to reset your password.",
  };
}

export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: str(formData, "password"),
    confirmPassword: str(formData, "confirmPassword"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrors(parsed.error) };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      status: "error",
      message: "Your reset link has expired. Request a new one from the Forgot password page.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") {
      return { status: "error", fieldErrors: { password: ["Choose a password you haven't used here before."] } };
    }
    if (error.code === "weak_password") {
      return { status: "error", fieldErrors: { password: [error.message] } };
    }
    console.error("updateUser(password) failed", { code: error.code, status: error.status });
    return { status: "error", message: GENERIC_ERROR };
  }

  redirect("/dashboard");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
