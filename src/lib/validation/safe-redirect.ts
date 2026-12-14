/**
 * Returns `next` only when it is a same-origin relative path; otherwise the
 * fallback. Prevents open redirects through ?next=https://evil.example.
 */
export function safeRedirectPath(next: unknown, fallback = "/dashboard"): string {
  if (typeof next !== "string" || next.length === 0 || next.length > 512) {
    return fallback;
  }
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  if (/[\u0000-\u001f]/.test(next)) {
    return fallback;
  }
  return next;
}
