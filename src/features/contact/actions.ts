"use server";

import { z } from "zod";
import type { ActionState } from "@/features/teaching/schemas";
import { log } from "@/lib/log";
import { requestIp, TOO_MANY, withinLimits } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

/** Public contact form. Rate-limited per IP; stored for admins to read. */
export async function sendContactAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (fd.get("website")) return { status: "success", message: "Thanks! We'll get back to you soon." }; // honeypot
  const p = z
    .object({
      name: z.string().trim().min(2, "Enter your name").max(120),
      email: z.email("Enter a valid email").max(254),
      phone: z.union([z.literal(""), z.string().trim().regex(/^\+?[0-9 ()-]{6,20}$/, "Enter a valid phone number")]),
      subject: z.string().trim().max(200),
      message: z.string().trim().min(5, "Tell us a little more").max(5000),
    })
    .safeParse({ name: fd.get("name"), email: fd.get("email"), phone: fd.get("phone") ?? "", subject: fd.get("subject") ?? "", message: fd.get("message") });
  if (!p.success) return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(p.error).fieldErrors as Record<string, string[]> };
  const ip = await requestIp();
  if (!(await withinLimits([{ scope: "contact", subject: ip, limit: 5, windowSeconds: 3600 }]))) return { status: "error", message: TOO_MANY };
  const { error } = await createAdminClient().from("contact_messages").insert({ ...p.data, phone: p.data.phone || null });
  if (error) {
    log.error("contact.insert_failed", { code: error.code });
    return { status: "error", message: "Couldn't send your message. Please email us instead." };
  }
  return { status: "success", message: "Thanks! We'll get back to you soon." };
}
