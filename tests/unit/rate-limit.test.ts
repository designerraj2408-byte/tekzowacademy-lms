import { describe, expect, it } from "vitest";
import { AUTH_LIMITS, clientIp, limitKey } from "@/lib/security/rate-limit-keys";

describe("rate limit keys", () => {
  it("prefers x-real-ip, then the first x-forwarded-for hop", () => {
    const h = (m: Record<string, string>) => (n: string) => m[n] ?? null;
    expect(clientIp(h({ "x-real-ip": "1.2.3.4", "x-forwarded-for": "9.9.9.9" }))).toBe("1.2.3.4");
    expect(clientIp(h({ "x-forwarded-for": " 5.6.7.8 , 10.0.0.1" }))).toBe("5.6.7.8");
    expect(clientIp(h({}))).toBe("unknown");
  });
  it("hashes subjects so raw IPs and emails are not stored", () => {
    const k = limitKey("login:email", "Someone@Example.com ");
    expect(k).toMatch(/^login:email:[0-9a-f]{40}$/);
    expect(k).not.toContain("example");
    expect(limitKey("login:email", "someone@example.com")).toBe(k);
    expect(limitKey("forgot:email", "someone@example.com")).not.toBe(k);
  });
  it("keeps per-email limits tighter than per-IP limits", () => {
    expect(AUTH_LIMITS.login.email.limit).toBeLessThan(AUTH_LIMITS.login.ip.limit);
    expect(AUTH_LIMITS.forgot.email.limit).toBeLessThan(AUTH_LIMITS.forgot.ip.limit);
  });
});
