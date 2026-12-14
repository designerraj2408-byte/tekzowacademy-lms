import "server-only";

import { headers } from "next/headers";
import { log } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp, limitKey, type LimitRule } from "./rate-limit-keys";

export const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";

export async function requestIp(): Promise<string> {
  const h = await headers();
  return clientIp((name) => h.get(name));
}

/**
 * Counts one hit against every rule; returns false if any is over its limit.
 * Fails open (allows) if the limiter itself is unavailable, so a database
 * hiccup never locks everyone out; Supabase Auth keeps its own limits too.
 */
export async function withinLimits(rules: LimitRule[]): Promise<boolean> {
  try {
    const supabase = createAdminClient();
    const results = await Promise.all(
      rules.map((r) =>
        supabase.rpc("rate_limit_hit", { _key: limitKey(r.scope, r.subject), _limit: r.limit, _window_seconds: r.windowSeconds }),
      ),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      log.error("rate_limit.unavailable", { code: failed.error.code });
      return true;
    }
    const blocked = rules.filter((_, i) => results[i].data === false);
    if (blocked.length) log.warn("rate_limit.blocked", { scopes: blocked.map((b) => b.scope) });
    return blocked.length === 0;
  } catch (error) {
    log.error("rate_limit.unavailable", { message: error instanceof Error ? error.message : "unknown" });
    return true;
  }
}
