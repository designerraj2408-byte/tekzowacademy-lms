/**
 * Pure role helpers. These decide routing and UI only; the database enforces
 * access through RLS and every privileged server action re-checks roles.
 */
export const APP_ROLES = ["student", "teacher", "admin", "super_admin"] as const;
export type AppRole = (typeof APP_ROLES)[number];

export type Portal = "student" | "teacher" | "admin";

/** Highest privilege first. */
const ROLE_PRIORITY: readonly AppRole[] = ["super_admin", "admin", "teacher", "student"];

export const PORTAL_ROLES: Record<Portal, readonly AppRole[]> = {
  student: ["student"],
  teacher: ["teacher", "admin", "super_admin"],
  admin: ["admin", "super_admin"],
};

export const PORTAL_HOME: Record<Portal, string> = {
  student: "/student/dashboard",
  teacher: "/teacher/dashboard",
  admin: "/admin/dashboard",
};

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === "string" && (APP_ROLES as readonly string[]).includes(value);
}

/** Drops unknown values so a malformed row can never grant access. */
export function normalizeRoles(values: readonly unknown[]): AppRole[] {
  return [...new Set(values.filter(isAppRole))];
}

export function hasAnyRole(roles: readonly AppRole[], allowed: readonly AppRole[]): boolean {
  return roles.some((role) => allowed.includes(role));
}

export function canAccessPortal(roles: readonly AppRole[], portal: Portal): boolean {
  return hasAnyRole(roles, PORTAL_ROLES[portal]);
}

export function highestRole(roles: readonly AppRole[]): AppRole | null {
  return ROLE_PRIORITY.find((role) => roles.includes(role)) ?? null;
}

/** Where a signed-in user lands after login or on /dashboard. */
export function homePathForRoles(roles: readonly AppRole[]): string | null {
  const top = highestRole(roles);
  if (!top) return null;
  if (top === "super_admin" || top === "admin") return PORTAL_HOME.admin;
  if (top === "teacher") return PORTAL_HOME.teacher;
  return PORTAL_HOME.student;
}

/** Portal a pathname belongs to, if any. */
export function portalForPath(pathname: string): Portal | null {
  const segment = pathname.split("/")[1];
  return segment === "student" || segment === "teacher" || segment === "admin" ? segment : null;
}

export const ROLE_LABEL: Record<AppRole, string> = {
  student: "Student",
  teacher: "Teacher",
  admin: "Admin",
  super_admin: "Super Admin",
};
