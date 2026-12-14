import { APP_ROLES, type AppRole } from "@/lib/permissions/roles";

/** Parsing of admin list filters from URL search params. Pure; unit tested. */

type Raw = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

function page(v: string | string[] | undefined): number {
  const n = Number.parseInt(one(v), 10);
  return Number.isFinite(n) && n >= 1 && n <= 10_000 ? n : 1;
}

export const USERS_PAGE_SIZE = 25;
export const AUDIT_PAGE_SIZE = 50;

export type UserFilters = { q: string; role: AppRole | null; status: "active" | "deactivated" | null; page: number };

export function parseUserFilters(raw: Raw): UserFilters {
  const role = one(raw.role);
  const status = one(raw.status);
  return {
    q: one(raw.q).slice(0, 100),
    role: (APP_ROLES as readonly string[]).includes(role) ? (role as AppRole) : null,
    status: status === "active" || status === "deactivated" ? status : null,
    page: page(raw.page),
  };
}

export const COURSE_STATUSES = ["draft", "in_review", "published", "archived"] as const;
export type CourseStatus = (typeof COURSE_STATUSES)[number];
export type CourseFilters = { q: string; status: CourseStatus | null };

export function parseCourseFilters(raw: Raw): CourseFilters {
  const status = one(raw.status);
  return {
    q: one(raw.q).slice(0, 100),
    status: (COURSE_STATUSES as readonly string[]).includes(status) ? (status as CourseStatus) : null,
  };
}

export const AUDIT_ENTITIES = ["user", "course", "enrollment", "category", "announcement"] as const;
export type AuditFilters = { entity: (typeof AUDIT_ENTITIES)[number] | null; page: number };

export function parseAuditFilters(raw: Raw): AuditFilters {
  const entity = one(raw.entity);
  return {
    entity: (AUDIT_ENTITIES as readonly string[]).includes(entity) ? (entity as AuditFilters["entity"]) : null,
    page: page(raw.page),
  };
}

export const RANGES = { "7d": 7, "30d": 30, "90d": 90, "365d": 365, all: null } as const;
export type RangeKey = keyof typeof RANGES;
export const RANGE_LABEL: Record<RangeKey, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "365d": "Last 12 months",
  all: "All time",
};

export function parseRange(v: string | string[] | undefined): RangeKey {
  const r = one(v);
  return r in RANGES ? (r as RangeKey) : "30d";
}

/** ISO start of the range (null = all time). `now` is injectable for tests. */
export function rangeStart(range: RangeKey, now: number): string | null {
  const days = RANGES[range];
  return days === null ? null : new Date(now - days * 86_400_000).toISOString();
}

/** Builds a query string, dropping empty values and page 1. */
export function qs(params: Record<string, string | number | null | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === null || v === undefined || v === "") continue;
    if (k === "page" && Number(v) === 1) continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}
