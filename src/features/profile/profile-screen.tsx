import { PageHeader } from "@/components/layout/dashboard-parts";
import { PasswordForm, ProfileForm } from "@/features/profile/components/profile-forms";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Portal } from "@/lib/permissions/roles";

/** Profile & settings, shared by every portal. */
export async function ProfileScreen({ portal }: { portal: Portal }) {
  const access = await requirePortal(portal, `/${portal}/profile`);
  if (!access.ok) return null;
  const supabase = await createClient();
  const { data: p } = await supabase.from("profiles").select("full_name, phone, timezone").eq("id", access.user.id).single();
  return (
    <>
      <PageHeader title="Profile & settings" description="Your personal details, time zone and password." />
      <div className="grid max-w-2xl gap-5">
        <Card title="Personal details" description="Your name appears on certificates and to your instructors.">
          <ProfileForm fullName={p?.full_name ?? ""} phone={p?.phone ?? ""} timezone={p?.timezone ?? "Asia/Kolkata"} email={access.user.email} />
        </Card>
        <Card title="Security" description="Use at least 8 characters. You'll stay signed in on this device.">
          <PasswordForm />
        </Card>
      </div>
    </>
  );
}
