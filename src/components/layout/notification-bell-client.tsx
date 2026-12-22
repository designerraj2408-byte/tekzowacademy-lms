"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Bell } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { markNotificationsReadAction } from "@/features/assessments/actions";
import { cn } from "@/lib/utils";

type Item = { id: string; title: string; body: string | null; action_url: string | null; read_at: string | null; created_at: string };

function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function NotificationBellClient({ items, unread }: { items: Item[]; unread: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const portal = usePathname()?.split("/")[1];
  const allHref = portal === "student" || portal === "teacher" || portal === "admin" ? `/${portal}/notifications` : null;

  const markAll = () =>
    startTransition(async () => {
      await markNotificationsReadAction();
      router.refresh();
    });

  const open = (n: Item) => {
    if (!n.read_at) void markNotificationsReadAction([n.id]);
    if (n.action_url) router.push(n.action_url as Parameters<typeof router.push>[0]);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        className="relative grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unread ? (
          <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-brand-cyan px-1 text-[10px] leading-4 font-semibold text-brand-navy">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center justify-between">
            Notifications
            {unread ? (
              <button type="button" onClick={markAll} disabled={pending} className="text-xs font-medium text-brand-blue-deep hover:underline">
                Mark all read
              </button>
            ) : null}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {items.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">You&rsquo;re all caught up.</p>
        ) : (
          <DropdownMenuGroup className="max-h-96 overflow-y-auto">
            {items.map((n) => (
              <DropdownMenuItem key={n.id} onClick={() => open(n)} className="grid gap-0.5 py-2">
                <span className={cn("text-sm", !n.read_at && "font-semibold")}>
                  {!n.read_at ? <span className="mr-1.5 inline-block size-2 rounded-full bg-brand-cyan" aria-label="Unread" /> : null}
                  {n.title}
                </span>
                {n.body ? <span className="line-clamp-2 text-xs text-muted-foreground">{n.body}</span> : null}
                <span className="text-[11px] text-muted-foreground" suppressHydrationWarning>
                  {timeAgo(n.created_at)}
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        )}
        {allHref ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href={allHref as never} />} className="justify-center text-sm font-medium text-brand-blue-deep">
              View all notifications
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

