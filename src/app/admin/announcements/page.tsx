import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { AnnouncementForm } from "@/features/admin/components/announcement-form";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Announcements" };

export default function AnnouncementsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Announcements />
    </Suspense>
  );
}

async function Announcements() {
  const access = await requirePortal("admin", "/admin/announcements");
  if (!access.ok) return null;
  return (
    <>
      <PageHeader title="Announcements" description="Send an in-app notification. It appears under the bell for every recipient." />
      <div className="max-w-2xl">
        <Card title="New announcement" description="Email delivery comes once an email provider is connected. Sent announcements are recorded in the audit log.">
          <AnnouncementForm />
        </Card>
      </div>
    </>
  );
}
