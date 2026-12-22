import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/states/states";
import { NotificationsScreen } from "@/features/notifications/notifications-screen";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <NotificationsScreen portal="teacher" />
    </Suspense>
  );
}
