import Link from "next/link";
import { Bell } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState } from "@/components/states/states";
import { MarkAllRead } from "./mark-all-read";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import type { Portal } from "@/lib/permissions/roles";

/** Full notification history for the signed-in user (RLS: own rows only). */
export async function NotificationsScreen({ portal }: { portal: Portal }) {
  const access = await requirePortal(portal, `/${portal}/notifications`);
  if (!access.ok) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("id, title, body, action_url, read_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const items = data ?? [];
  const unread = items.filter((n) => !n.read_at).length;
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
  return (
    <>
      <PageHeader
        title="Notifications"
        description={unread ? `${unread} unread` : "You're all caught up."}
        actions={unread ? <MarkAllRead /> : undefined}
      />
      {items.length === 0 ? (
        <EmptyState art="generic" icon={Bell} title="No notifications yet" description="Grades, enrolments, class updates and replies will show up here." />
      ) : (
        <ul className="surface divide-y overflow-hidden">
          {items.map((n) => {
            const inner = (
              <div className="flex gap-3 px-5 py-4">
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read_at ? "bg-transparent" : "bg-brand-cyan")} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className={cn("text-sm", n.read_at ? "text-foreground" : "font-semibold text-foreground")}>
                    {!n.read_at ? <span className="sr-only">Unread: </span> : null}
                    {n.title}
                  </p>
                  {n.body ? <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p> : null}
                  <p className="mt-1 text-xs text-muted-foreground">{dt.format(new Date(n.created_at))}</p>
                </div>
              </div>
            );
            return (
              <li key={n.id}>
                {n.action_url && n.action_url.startsWith("/") ? (
                  <Link href={n.action_url as never} className="block transition-colors hover:bg-muted/50">{inner}</Link>
                ) : (
                  inner
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
