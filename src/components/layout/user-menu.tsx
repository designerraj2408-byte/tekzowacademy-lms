import { getCurrentUser } from "@/lib/auth/session";
import {
  PORTAL_HOME,
  ROLE_LABEL,
  canAccessPortal,
  highestRole,
  type Portal,
} from "@/lib/permissions/roles";
import { UserMenuClient } from "./user-menu-client";

const PORTAL_LABEL: Record<Portal, string> = {
  student: "Student portal",
  teacher: "Teacher portal",
  admin: "Admin portal",
};

/** Server component: reads the session, passes only display fields to the client. */
export async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;

  const top = highestRole(user.roles);
  const portals = (Object.keys(PORTAL_HOME) as Portal[])
    .filter((p) => canAccessPortal(user.roles, p))
    .map((p) => ({ label: PORTAL_LABEL[p], href: PORTAL_HOME[p] }));

  return (
    <UserMenuClient
      user={{
        name: user.fullName,
        email: user.email,
        roleLabel: top ? ROLE_LABEL[top] : "No role",
        portals,
      }}
    />
  );
}

export function UserMenuSkeleton() {
  return (
    <div className="flex items-center gap-2" aria-hidden="true">
      <div className="size-8 animate-pulse rounded-full bg-muted" />
      <div className="hidden h-4 w-24 animate-pulse rounded bg-muted sm:block" />
    </div>
  );
}
