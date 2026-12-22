import "server-only";

import { resolveSiteUrl } from "@/lib/env";
import { log } from "@/lib/log";

/**
 * Transactional email through Resend's HTTP API. Optional: without
 * RESEND_API_KEY the app works and only in-app notifications are sent.
 */
export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Tekzow Academy <no-reply@tekzowacademy.com>";
  if (!key || !to) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, html }),
      cache: "no-store",
    });
    if (!res.ok) {
      log.warn("email.failed", { status: res.status, subject });
      return false;
    }
    return true;
  } catch (e) {
    log.warn("email.error", { error: e instanceof Error ? e.message : String(e) });
    return false;
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Simple branded layout. All dynamic values are escaped. */
export function emailLayout(title: string, paragraphs: string[], cta?: { label: string; url: string }) {
  const body = paragraphs.map((p) => `<p style="margin:0 0 12px;line-height:1.6">${esc(p)}</p>`).join("");
  const button = cta
    ? `<p style="margin:20px 0"><a href="${esc(cta.url)}" style="background:#14234B;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">${esc(cta.label)}</a></p>`
    : "";
  const site = resolveSiteUrl()?.replace(/\/$/, "");
  // Header banner (JPEG for email-client support); plain text logo if the site URL isn't known.
  const header = site
    ? `<div style="position:relative;border-radius:12px 12px 0 0;overflow:hidden;background:#14234B"><img src="${esc(site)}/brand/email-header.jpg" width="512" alt="" style="display:block;width:100%;height:auto;border:0"><p style="margin:0;padding:0 24px 16px;font-size:18px;font-weight:700;color:#fff;background:#14234B">TEKZOW <span style="color:#35BCEB">ACADEMY</span></p></div>`
    : `<p style="font-size:18px;font-weight:700;margin:0 0 16px">TEKZOW <span style="color:#379ECD">ACADEMY</span></p>`;
  return `<!doctype html><html><body style="margin:0;background:#F4F8FC;font-family:Arial,sans-serif;color:#14234B">
<div style="max-width:560px;margin:0 auto;padding:24px">
${header}
<div style="background:#fff;border-radius:${site ? "0 0 12px 12px" : "12px"};padding:24px"><h1 style="font-size:20px;margin:0 0 16px">${esc(title)}</h1>${body}${button}</div>
<p style="font-size:12px;color:#5b6787;margin-top:16px">Tekzow Academy · Electronic City, Bengaluru · info@tekzowacademy.com</p>
</div></body></html>`;
}

/** Looks up a user's email with the service-role client (server only). */
export async function emailForUser(userId: string): Promise<string | null> {
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const { data } = await createAdminClient().auth.admin.getUserById(userId);
  return data.user?.email ?? null;
}
