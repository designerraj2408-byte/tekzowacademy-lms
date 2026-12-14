import { connection } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Uptime check for monitors (e.g. UptimeRobot, Better Stack): 200 when the
 * app and database answer, 503 otherwise. Reveals no data or versions.
 */
export async function GET() {
  await connection(); // always run at request time, never prerendered
  let db = "ok";
  try {
    const supabase = createPublicClient();
    const { error } = await supabase.from("categories").select("id", { head: true, count: "exact" }).limit(1);
    if (error) db = "error";
  } catch {
    db = "error";
  }
  return Response.json(
    { status: db === "ok" ? "ok" : "degraded", db, time: new Date().toISOString() },
    { status: db === "ok" ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
