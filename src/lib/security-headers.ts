/**
 * Security headers for every response. Built without nonces so static and
 * partially prerendered pages keep working (a nonce forces dynamic
 * rendering); inline scripts are therefore allowed, but everything else is
 * limited to this site, Supabase and YouTube's player.
 */
export function buildCsp({ supabaseUrl, isDev }: { supabaseUrl?: string; isDev: boolean }): string {
  let supabase = "https://*.supabase.co";
  let supabaseWs = "wss://*.supabase.co";
  try {
    if (supabaseUrl) {
      const host = new URL(supabaseUrl).host;
      supabase = `https://${host}`;
      supabaseWs = `wss://${host}`;
    }
  } catch {
    // keep the wildcard fallback
  }
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", "https://www.youtube.com", "https://s.ytimg.com", "https://checkout.razorpay.com", ...(isDev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "blob:", "data:", supabase, "https://i.ytimg.com", "https://*.razorpay.com"],
    "font-src": ["'self'"],
    "connect-src": ["'self'", supabase, supabaseWs, "https://api.razorpay.com", "https://lumberjack.razorpay.com", ...(isDev ? ["ws:"] : [])],
    "frame-src": ["https://www.youtube-nocookie.com", "https://www.youtube.com", "https://api.razorpay.com", "https://checkout.razorpay.com"],
    "media-src": ["'self'", supabase],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
  };
  const parts = Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`);
  if (!isDev) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

export function securityHeaders(opts: { supabaseUrl?: string; isDev: boolean }) {
  return [
    { key: "Content-Security-Policy", value: buildCsp(opts) },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}
