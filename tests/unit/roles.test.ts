import { describe, expect, it } from "vitest";
import {
  canAccessPortal,
  highestRole,
  homePathForRoles,
  normalizeRoles,
  portalForPath,
} from "@/lib/permissions/roles";

describe("normalizeRoles", () => {
  it("drops unknown and malformed values", () => {
    expect(normalizeRoles(["student", "root", "", null, 7, "ADMIN"])).toEqual(["student"]);
  });
  it("deduplicates", () => {
    expect(normalizeRoles(["teacher", "teacher"])).toEqual(["teacher"]);
  });
});

describe("canAccessPortal", () => {
  it("student reaches only the student portal", () => {
    expect(canAccessPortal(["student"], "student")).toBe(true);
    expect(canAccessPortal(["student"], "teacher")).toBe(false);
    expect(canAccessPortal(["student"], "admin")).toBe(false);
  });
  it("teacher reaches teacher portal but not admin", () => {
    expect(canAccessPortal(["teacher"], "teacher")).toBe(true);
    expect(canAccessPortal(["teacher"], "admin")).toBe(false);
  });
  it("admin and super_admin reach admin and teacher portals", () => {
    for (const role of ["admin", "super_admin"] as const) {
      expect(canAccessPortal([role], "admin")).toBe(true);
      expect(canAccessPortal([role], "teacher")).toBe(true);
    }
  });
  it("no roles means no access", () => {
    expect(canAccessPortal([], "student")).toBe(false);
  });
});

describe("homePathForRoles", () => {
  it("routes to the highest role's home", () => {
    expect(homePathForRoles(["student"])).toBe("/student/dashboard");
    expect(homePathForRoles(["student", "teacher"])).toBe("/teacher/dashboard");
    expect(homePathForRoles(["teacher", "admin", "student"])).toBe("/admin/dashboard");
    expect(homePathForRoles(["super_admin"])).toBe("/admin/dashboard");
  });
  it("returns null without roles", () => {
    expect(homePathForRoles([])).toBeNull();
    expect(highestRole([])).toBeNull();
  });
});

describe("portalForPath", () => {
  it("maps portal paths", () => {
    expect(portalForPath("/admin/users")).toBe("admin");
    expect(portalForPath("/student")).toBe("student");
    expect(portalForPath("/students")).toBeNull();
    expect(portalForPath("/")).toBeNull();
  });
});

describe("portal navigation", async () => {
  const { PORTAL_NAV, portalNavItems } = await import("@/components/layout/nav-config");
  const { activeHref } = await import("@/components/layout/sidebar-nav");
  it("every portal link stays inside its portal (or the public catalogue)", () => {
    for (const portal of ["student", "teacher", "admin"] as const) {
      for (const item of portalNavItems(portal)) {
        expect(item.href.startsWith(`/${portal}/`) || item.href === "/courses").toBe(true);
      }
    }
  });
  it("highlights the most specific matching item", () => {
    const groups = PORTAL_NAV.teacher.groups;
    expect(activeHref(groups, "/teacher/courses/new")).toBe("/teacher/courses/new");
    expect(activeHref(groups, "/teacher/courses/abc/curriculum")).toBe("/teacher/courses");
    expect(activeHref(groups, "/elsewhere")).toBeNull();
  });
});
