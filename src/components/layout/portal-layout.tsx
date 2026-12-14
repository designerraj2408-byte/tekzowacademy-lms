import { Suspense } from "react";
import { PageLoading } from "@/components/states/states";
import type { Portal } from "@/lib/permissions/roles";
import { PortalGate } from "./portal-gate";
import { PortalShell } from "./portal-shell";
import { UserMenu, UserMenuSkeleton } from "./user-menu";

/** Shared server layout for /student, /teacher and /admin. */
export function PortalLayout({ portal, children }: { portal: Portal; children: React.ReactNode }) {
  return (
    <PortalShell
      portal={portal}
      userMenu={
        <Suspense fallback={<UserMenuSkeleton />}>
          <UserMenu />
        </Suspense>
      }
    >
      <Suspense fallback={<PageLoading />}>
        <PortalGate portal={portal}>{children}</PortalGate>
      </Suspense>
    </PortalShell>
  );
}
