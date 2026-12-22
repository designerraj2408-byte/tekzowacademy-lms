import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { getSiteSettings } from "@/features/settings/queries";
import { ContactSettingsForm, PolicyForm, WebsiteContentForm } from "@/features/settings/settings-forms";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";
import { razorpayConfig } from "@/lib/razorpay";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Settings />
    </Suspense>
  );
}

function Status({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <li className="flex items-start justify-between gap-3 py-2">
      <div>
        <p className="font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <span className={ok ? "text-sm font-semibold text-success" : "text-sm font-semibold text-warning"}>{ok ? "Connected" : "Not set"}</span>
    </li>
  );
}

async function Settings() {
  const access = await requirePortal("admin", "/admin/settings");
  if (!access.ok) return null;
  const s = await getSiteSettings();
  const rp = razorpayConfig();
  return (
    <>
      <PageHeader title="Settings" description="Website content, contact details, policies and integrations." />
      <div className="grid max-w-3xl gap-5">
        <Card title="Integrations" description="Set these as environment variables in Vercel, then redeploy.">
          <ul className="divide-y text-sm">
            <Status ok={Boolean(rp)} label="Razorpay payments" hint="RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET" />
            <Status ok={Boolean(rp?.webhookSecret)} label="Razorpay webhook" hint="RAZORPAY_WEBHOOK_SECRET · URL: /api/payments/razorpay/webhook" />
            <Status ok={Boolean(process.env.RESEND_API_KEY)} label="Email (Resend)" hint="RESEND_API_KEY, EMAIL_FROM" />
            <Status ok={Boolean(process.env.CRON_SECRET)} label="Live-class reminders" hint="CRON_SECRET · scheduled call to /api/cron/live-reminders" />
          </ul>
        </Card>
        <Card title="Website content" description="Home page statistics, the partners strip and footer social links.">
          <WebsiteContentForm stats={s.homeStats} showPartners={s.showPartners} social={s.social} />
        </Card>
        <Card title="Contact details" description="Shown in the footer, contact page, invoices and support page.">
          <ContactSettingsForm contact={s.contact} />
        </Card>
        <Card title="Privacy policy"><PolicyForm policyKey="policy_privacy" text={s.privacy} /></Card>
        <Card title="Terms of use"><PolicyForm policyKey="policy_terms" text={s.terms} /></Card>
        <Card title="Refund policy"><PolicyForm policyKey="policy_refund" text={s.refund} /></Card>
      </div>
    </>
  );
}
