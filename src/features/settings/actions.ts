"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/features/teaching/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { canAccessPortal } from "@/lib/permissions/roles";
import { createClient } from "@/lib/supabase/server";
import { SETTINGS_TAG, SOCIAL_KEYS } from "./queries";

async function admin() {
  const u = await getCurrentUser();
  return u && u.status === "active" && canAccessPortal(u.roles, "admin") ? u : null;
}
const NOT_ADMIN: ActionState = { status: "error", message: "Only active admins can do this." };

export async function saveContactSettingsAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = z
    .object({
      phone: z.string().trim().regex(/^\+?[0-9 ()-]{6,20}$/, "Enter a valid phone number"),
      email: z.email("Enter a valid email"),
      address: z.string().trim().min(5).max(300),
      whatsapp: z.string().trim().regex(/^\d{8,15}$/, "Digits only, with country code (e.g. 916362850853)"),
    })
    .safeParse({ phone: fd.get("phone"), email: fd.get("email"), address: fd.get("address"), whatsapp: fd.get("whatsapp") });
  if (!p.success) return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(p.error).fieldErrors as Record<string, string[]> };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_setting", { _key: "contact", _value: p.data });
  if (error) return { status: "error", message: "Couldn't save." };
  updateTag(SETTINGS_TAG);
  return { status: "success", message: "Contact details saved." };
}

export async function savePolicyAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = z
    .object({ key: z.enum(["policy_privacy", "policy_terms", "policy_refund"]), text: z.string().trim().min(20, "Policy text is too short").max(20000) })
    .safeParse({ key: fd.get("key"), text: fd.get("text") });
  if (!p.success) return { status: "error", message: p.error.issues[0]?.message ?? "Invalid policy.", fieldErrors: { text: [p.error.issues[0]?.message ?? "Invalid"] } };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_setting", { _key: p.data.key, _value: p.data.text });
  if (error) return { status: "error", message: "Couldn't save." };
  updateTag(SETTINGS_TAG);
  return { status: "success", message: "Policy saved." };
}

export async function setMessageStatusAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = z.object({ id: z.uuid(), status: z.enum(["new", "read", "closed"]) }).safeParse({ id: fd.get("messageId"), status: fd.get("status") });
  if (!p.success) return { status: "error", message: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.from("contact_messages").update({ status: p.data.status }).eq("id", p.data.id);
  if (error) return { status: "error", message: "Couldn't update." };
  const { revalidatePath } = await import("next/cache");
  revalidatePath("/admin/messages");
  return { status: "success", message: "Updated." };
}

export async function saveWebsiteContentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const stats: { label: string; value: string }[] = [];
  for (let i = 0; i < 4; i++) {
    const label = String(fd.get(`stat_label_${i}`) ?? "").trim();
    const value = String(fd.get(`stat_value_${i}`) ?? "").trim();
    if (!label && !value) continue;
    if (!label || !value || label.length > 40 || value.length > 24) return { status: "error", message: `Stat ${i + 1}: give both a label (max 40) and a value (max 24).` };
    stats.push({ label, value });
  }
  const social: Record<string, string> = {};
  for (const k of SOCIAL_KEYS) {
    const v = String(fd.get(`social_${k}`) ?? "").trim();
    if (!v) continue;
    if (!/^https:\/\/\S+$/.test(v) || v.length > 300) return { status: "error", message: `The ${k} link must be a full https:// address.`, fieldErrors: { [`social_${k}`]: ["Use a full https:// link"] } };
    social[k] = v;
  }
  const supabase = await createClient();
  const results = await Promise.all([
    supabase.rpc("admin_set_setting", { _key: "home_stats", _value: stats }),
    supabase.rpc("admin_set_setting", { _key: "show_partners", _value: fd.get("show_partners") === "on" }),
    supabase.rpc("admin_set_setting", { _key: "social", _value: social }),
  ]);
  if (results.some((r) => r.error)) return { status: "error", message: "Couldn't save." };
  updateTag(SETTINGS_TAG);
  return { status: "success", message: "Website content saved." };
}
