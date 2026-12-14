import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PermissionDenied, PageLoading } from "@/components/states/states";
import { getCurrentUser } from "@/lib/auth/session";
import { homePathForRoles } from "@/lib/permissions/roles";

/** /dashboard: sends each user to the home of their highest role. */
export default function DashboardRedirectPage() {
  return (
    <main id="main" className="px-4 py-10">
      <Suspense fallback={<PageLoading label="Opening your dashboard…" />}>
        <RoleRedirect />
      </Suspense>
    </main>
  );
}

async function RoleRedirect() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  if (user.status !== "active") return <PermissionDenied reason="deactivated" />;
  const home = homePathForRoles(user.roles);
  if (!home) return <PermissionDenied />;
  redirect(home);
}
