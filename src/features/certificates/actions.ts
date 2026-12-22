"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionState } from "@/features/teaching/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { canAccessPortal } from "@/lib/permissions/roles";
import { createClient } from "@/lib/supabase/server";

export async function claimCertificateAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const courseId = z.uuid().safeParse(fd.get("courseId"));
  if (!courseId.success) return { status: "error", message: "Invalid course." };
  const user = await getCurrentUser();
  if (!user || user.status !== "active") return { status: "error", message: "Please log in again." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("claim_certificate", { _course_id: courseId.data });
  if (error || !data) return { status: "error", message: error?.code === "P0001" ? error.message : "Couldn't issue the certificate." };
  revalidatePath("/student/certificates");
  redirect(`/student/certificates/${encodeURIComponent(data)}`);
}

export async function setCertificateRevokedAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || user.status !== "active" || !canAccessPortal(user.roles, "admin")) return { status: "error", message: "Only admins can do this." };
  const p = z.object({ id: z.uuid(), revoked: z.enum(["1", "0"]) }).safeParse({ id: fd.get("certificateId"), revoked: fd.get("revoked") });
  if (!p.success) return { status: "error", message: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_certificate_revoked", { _certificate_id: p.data.id, _revoked: p.data.revoked === "1" });
  if (error) return { status: "error", message: "Couldn't update the certificate." };
  revalidatePath("/admin/certificates");
  return { status: "success", message: p.data.revoked === "1" ? "Certificate revoked." : "Certificate restored." };
}
