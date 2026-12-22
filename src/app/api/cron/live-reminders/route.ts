import { NextResponse } from "next/server";
import { emailForUser, emailLayout, sendEmail } from "@/lib/email";
import { publicEnv } from "@/lib/env";
import { log } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Sends "starting soon" reminders (in-app + email) for live classes in the
 * next hour. Call every 10–15 minutes with `Authorization: Bearer CRON_SECRET`
 * (Supabase pg_cron, Vercel Cron on Pro, or any external scheduler).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { data, error } = await createAdminClient().rpc("send_live_class_reminders", { _within_minutes: 60 });
  if (error) {
    log.error("cron.reminders_failed", { code: error.code });
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
  let emailed = 0;
  if (process.env.RESEND_API_KEY) {
    const site = publicEnv().NEXT_PUBLIC_SITE_URL;
    for (const r of data ?? []) {
      const to = await emailForUser(r.student_id);
      if (!to) continue;
      const when = new Intl.DateTimeFormat("en-IN", { timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(r.starts_at));
      if (await sendEmail(to, `Starting soon: ${r.title}`, emailLayout(`Your live class starts at ${when} IST`, [r.title, "Join from your dashboard a few minutes early."], { label: "Open live classes", url: `${site}/student/live-classes` }))) emailed++;
    }
  }
  return NextResponse.json({ ok: true, reminders: data?.length ?? 0, emailed });
}
