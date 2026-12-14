import { createHash } from "node:crypto";

/** Pure helpers for rate-limit keys (unit tested). */

/** First client IP from proxy headers; Vercel sets x-real-ip and x-forwarded-for. */
export function clientIp(get: (name: string) => string | null): string {
  const real = get("x-real-ip")?.trim();
  if (real) return real;
  const forwarded = get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

/** Hashed key so raw IPs/emails are never stored. */
export function limitKey(scope: string, subject: string): string {
  const digest = createHash("sha256").update(`${scope}|${subject.trim().toLowerCase()}`).digest("hex").slice(0, 40);
  return `${scope}:${digest}`;
}

export type LimitRule = { scope: string; subject: string; limit: number; windowSeconds: number };

/** Limits for public auth forms (per IP, and per email where there is one). */
export const AUTH_LIMITS = {
  login: { ip: { limit: 20, windowSeconds: 900 }, email: { limit: 8, windowSeconds: 900 } },
  register: { ip: { limit: 6, windowSeconds: 3600 } },
  forgot: { ip: { limit: 6, windowSeconds: 3600 }, email: { limit: 3, windowSeconds: 3600 } },
  resetPassword: { ip: { limit: 10, windowSeconds: 900 } },
} as const;
