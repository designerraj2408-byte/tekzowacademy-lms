import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { PasswordForm, ProfileForm } from "@/features/profile/components/profile-forms";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const access = await requirePortal("student", "/student/profile");
  if (!access.ok) return null;
  const supabase = await createClient();
  const { data: p } = await supabase.from("profiles").select("full_name, phone, timezone").eq("id", access.user.id).single();
  return (
    <>
      <PageHeader title="Profile" description="Your details and password." />
      <div className="grid max-w-2xl gap-5">
        <Card title="Your details">
          <ProfileForm fullName={p?.full_name ?? ""} phone={p?.phone ?? ""} timezone={p?.timezone ?? "Asia/Kolkata"} email={access.user.email} />
        </Card>
        <Card title="Change password">
          <PasswordForm />
        </Card>
      </div>
    </>
  );
}
