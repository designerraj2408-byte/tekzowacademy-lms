import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  canAccessPortal,
  normalizeRoles,
  type AppRole,
  type Portal,
} from "@/lib/permissions/roles";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  status: "active" | "deactivated";
  roles: AppRole[];
  /** IANA time zone from the profile (default Asia/Kolkata). */
  timezone: string;
};

/**
 * Data Access Layer entry point. Verifies the session with the Supabase Auth
 * server (getUser) and loads profile + roles through RLS. Deduplicated per
 * request with React cache(). Returns null when signed out.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase.from("profiles").select("full_name, status, timezone").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
  ]);

  return {
    id: user.id,
    email: user.email ?? "",
    fullName: profile?.full_name ?? "",
    status: profile?.status ?? "active",
    timezone: profile?.timezone || "Asia/Kolkata",
    // Roles come only from the database; never from client input or user_metadata.
    roles: normalizeRoles((roleRows ?? []).map((r) => r.role)),
  };
});

export type PortalAccess =
  | { ok: true; user: CurrentUser }
  | { ok: false; reason: "deactivated" | "forbidden"; user: CurrentUser };

/**
 * Server-side portal guard. Redirects signed-out users to login; returns a
 * typed denial for signed-in users without the right role so pages can show
 * a permission-denied state instead of leaking content.
 */
export async function requirePortal(portal: Portal, nextPath: string): Promise<PortalAccess> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  if (user.status !== "active") return { ok: false, reason: "deactivated", user };
  if (!canAccessPortal(user.roles, portal)) return { ok: false, reason: "forbidden", user };
  return { ok: true, user };
}
