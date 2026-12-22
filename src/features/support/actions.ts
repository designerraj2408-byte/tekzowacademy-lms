"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionState } from "@/features/teaching/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { emailForUser, emailLayout, sendEmail } from "@/lib/email";
import { publicEnv } from "@/lib/env";
import { canAccessPortal } from "@/lib/permissions/roles";
import { withinLimits } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

const CATEGORIES = ["general", "course", "payment", "technical", "certificate"] as const;

async function active() {
  const u = await getCurrentUser();
  return u && u.status === "active" ? u : null;
}

export async function createTicketAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const p = z
    .object({
      subject: z.string().trim().min(3, "Add a short subject").max(160),
      category: z.enum(CATEGORIES),
      body: z.string().trim().min(5, "Describe the problem").max(5000),
    })
    .safeParse({ subject: fd.get("subject"), category: fd.get("category"), body: fd.get("body") });
  if (!p.success) return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(p.error).fieldErrors as Record<string, string[]> };
  const user = await active();
  if (!user) return { status: "error", message: "Please log in again." };
  if (!(await withinLimits([{ scope: "ticket", subject: user.id, limit: 5, windowSeconds: 3600 }]))) {
    return { status: "error", message: "You've opened several tickets recently. Please wait a little." };
  }
  const supabase = await createClient();
  const { data: t, error } = await supabase.from("support_tickets").insert({ subject: p.data.subject, category: p.data.category }).select("id").single();
  if (error || !t) return { status: "error", message: "Couldn't create the ticket." };
  const { error: mErr } = await supabase.from("support_messages").insert({ ticket_id: t.id, body: p.data.body });
  if (mErr) return { status: "error", message: "Couldn't save your message." };
  revalidatePath("/student/support");
  redirect(`/student/support/${t.id}`);
}

export async function replyTicketAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const p = z.object({ ticketId: z.uuid(), body: z.string().trim().min(1, "Write a reply").max(5000) }).safeParse({ ticketId: fd.get("ticketId"), body: fd.get("body") });
  if (!p.success) return { status: "error", message: p.error.issues[0]?.message ?? "Invalid reply." };
  const user = await active();
  if (!user) return { status: "error", message: "Please log in again." };
  const supabase = await createClient();
  const { data: ticket } = await supabase.from("support_tickets").select("id, user_id, ticket_number, subject").eq("id", p.data.ticketId).maybeSingle();
  if (!ticket) return { status: "error", message: "Ticket not found." };
  const { error } = await supabase.from("support_messages").insert({ ticket_id: ticket.id, body: p.data.body });
  if (error) return { status: "error", message: "Couldn't send the reply." };

  const staffReply = ticket.user_id !== user.id && canAccessPortal(user.roles, "admin");
  if (staffReply) {
    const to = await emailForUser(ticket.user_id);
    if (to) {
      void sendEmail(
        to,
        `Re: ${ticket.subject} (ticket #${ticket.ticket_number})`,
        emailLayout(`Reply to ticket #${ticket.ticket_number}`, [p.data.body], {
          label: "View ticket",
          url: `${publicEnv().NEXT_PUBLIC_SITE_URL}/student/support/${ticket.id}`,
        }),
      );
    }
  }
  revalidatePath(`/student/support/${ticket.id}`);
  revalidatePath(`/admin/support/${ticket.id}`);
  return { status: "success", message: "Reply sent." };
}

export async function setTicketStatusAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const p = z.object({ ticketId: z.uuid(), status: z.enum(["open", "closed"]) }).safeParse({ ticketId: fd.get("ticketId"), status: fd.get("status") });
  if (!p.success) return { status: "error", message: "Invalid request." };
  if (!(await active())) return { status: "error", message: "Please log in again." };
  const supabase = await createClient();
  const { error } = await supabase.from("support_tickets").update({ status: p.data.status }).eq("id", p.data.ticketId);
  if (error) return { status: "error", message: "Couldn't update the ticket." };
  revalidatePath(`/student/support/${p.data.ticketId}`);
  revalidatePath(`/admin/support/${p.data.ticketId}`);
  revalidatePath("/admin/support");
  return { status: "success", message: p.data.status === "closed" ? "Ticket closed." : "Ticket reopened." };
}
