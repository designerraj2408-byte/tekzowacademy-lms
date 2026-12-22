import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { log } from "@/lib/log";
import { createClient } from "@/lib/supabase/server";

/**
 * Join a live class: the database checks enrolment and the join window,
 * records attendance, and only then returns the meeting link.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/student/live-classes/[id]/join">) {
  const { id } = await params;
  const back = new URL("/student/live-classes", request.url);
  if (!z.uuid().safeParse(id).success) return NextResponse.redirect(back);
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent("/student/live-classes")}`, request.url));
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_live_class", { _live_class_id: id });
  if (error || typeof data !== "string" || !data.startsWith("https://")) {
    if (error && error.code !== "22023" && error.code !== "42501") log.error("live_class.join_failed", { code: error.code });
    back.searchParams.set("join", error?.code === "22023" ? "closed" : "denied");
    return NextResponse.redirect(back);
  }
  return NextResponse.redirect(data);
}
