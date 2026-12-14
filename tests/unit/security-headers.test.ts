import { describe, expect, it } from "vitest";
import { buildCsp, securityHeaders } from "@/lib/security-headers";

describe("security headers", () => {
  it("pins Supabase to the project host and blocks framing", () => {
    const csp = buildCsp({ supabaseUrl: "https://abc.supabase.co", isDev: false });
    expect(csp).toContain("connect-src 'self' https://abc.supabase.co wss://abc.supabase.co");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("upgrade-insecure-requests");
    expect(csp).not.toContain("unsafe-eval");
  });
  it("allows eval and websockets only in development", () => {
    const csp = buildCsp({ supabaseUrl: "https://abc.supabase.co", isDev: true });
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });
  it("falls back safely on a bad URL", () => {
    expect(buildCsp({ supabaseUrl: "not a url", isDev: false })).toContain("https://*.supabase.co");
  });
  it("sends the standard hardening headers", () => {
    const keys = securityHeaders({ isDev: false }).map((h) => h.key);
    expect(keys).toEqual(
      expect.arrayContaining(["Strict-Transport-Security", "X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Permissions-Policy"]),
    );
  });
});
