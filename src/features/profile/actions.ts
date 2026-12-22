"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/features/teaching/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { withinLimits } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

const fail = (e: z.ZodError): ActionState => ({ status: "error", message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(e).fieldErrors as Record<string, string[]> });

export async function updateProfileAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const p = z
    .object({
      fullName: z.string().trim().min(2, "Enter your name").max(120),
      phone: z.union([z.literal(""), z.string().trim().regex(/^\+?[0-9 ()-]{6,20}$/, "Enter a valid phone number")]),
      timezone: z.string().trim().min(1).max(64).refine((tz) => Intl.supportedValuesOf("timeZone").includes(tz) || tz === "UTC", "Choose a time zone"),
    })
    .safeParse({ fullName: fd.get("fullName"), phone: fd.get("phone") ?? "", timezone: fd.get("timezone") });
  if (!p.success) return fail(p.error);
  const user = await getCurrentUser();
  if (!user || user.status !== "active") return { status: "error", message: "Please log in again." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: p.data.fullName, phone: p.data.phone || null, timezone: p.data.timezone })
    .eq("id", user.id);
  if (error) return { status: "error", message: "Couldn't save your profile." };
  revalidatePath("/", "layout");
  return { status: "success", message: "Profile saved." };
}

export async function changePasswordAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const p = z
    .object({
      current: z.string().min(1, "Enter your current password").max(200),
      password: z.string().min(8, "Use at least 8 characters").max(72),
      confirm: z.string(),
    })
    .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match" })
    .safeParse({ current: fd.get("current"), password: fd.get("password"), confirm: fd.get("confirm") });
  if (!p.success) return fail(p.error);
  const user = await getCurrentUser();
  if (!user || user.status !== "active") return { status: "error", message: "Please log in again." };
  if (!(await withinLimits([{ scope: "password-change", subject: user.id, limit: 5, windowSeconds: 900 }]))) {
    return { status: "error", message: "Too many attempts. Please wait a few minutes." };
  }
  const supabase = await createClient();
  const { error: signInErr } = await supabase.auth.signInWithPassword({ email: user.email, password: p.data.current });
  if (signInErr) return { status: "error", message: "Your current password is incorrect.", fieldErrors: { current: ["Incorrect password"] } };
  const { error } = await supabase.auth.updateUser({ password: p.data.password });
  if (error) return { status: "error", message: error.message.includes("different") ? "Choose a password you haven't used here before." : "Couldn't change the password." };
  return { status: "success", message: "Password changed." };
}

export async function updateInstructorProfileAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const p = z
    .object({
      headline: z.string().trim().max(120),
      bio: z.string().trim().max(2000),
      expertise: z.array(z.string().trim().min(1).max(40)).max(12),
      years: z.union([z.literal(""), z.coerce.number().int().min(0).max(60)]),
    })
    .safeParse({
      headline: fd.get("headline") ?? "",
      bio: fd.get("bio") ?? "",
      expertise: String(fd.get("expertise") ?? "").split(",").map((x) => x.trim()).filter(Boolean),
      years: fd.get("years") ?? "",
    });
  if (!p.success) return fail(p.error);
  const user = await getCurrentUser();
  if (!user || user.status !== "active" || !user.roles.some((r) => r === "teacher" || r === "admin" || r === "super_admin")) return { status: "error", message: "Only instructors can edit a public profile." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ headline: p.data.headline, bio: p.data.bio, expertise: p.data.expertise, years_experience: p.data.years === "" ? null : p.data.years })
    .eq("id", user.id);
  if (error) return { status: "error", message: "Couldn't save your public profile." };
  const { updateTag } = await import("next/cache");
  updateTag("instructors");
  revalidatePath(`/instructors/${user.id}`);
  return { status: "success", message: "Public profile saved." };
}
