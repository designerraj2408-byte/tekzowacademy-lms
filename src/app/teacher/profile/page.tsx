import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/states/states";
import { ProfileScreen } from "@/features/profile/profile-screen";

export const metadata: Metadata = { title: "Profile & settings" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ProfileScreen portal="teacher" />
    </Suspense>
  );
}
