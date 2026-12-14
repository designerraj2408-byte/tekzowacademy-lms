import { PermissionDenied } from "@/components/states/states";
import { requirePortal } from "@/lib/auth/session";
import { PORTAL_HOME, homePathForRoles, type Portal } from "@/lib/permissions/roles";

/**
 * Server-side role check around a portal's content. Signed-out users are
 * redirected to login; users without the role see a permission-denied state.
 * Pages must still authorize their own data reads (layouts and pages render
 * independently), which they do through requirePortal / RLS.
 */
export async function PortalGate({ portal, children }: { portal: Portal; children: React.ReactNode }) {
  const access = await requirePortal(portal, PORTAL_HOME[portal]);
  if (!access.ok) {
    return <PermissionDenied reason={access.reason} homeHref={homePathForRoles(access.user.roles)} />;
  }
  return <>{children}</>;
}
