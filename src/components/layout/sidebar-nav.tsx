"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { NavGroup } from "./nav-config";

type SidebarNavProps = {
  groups: NavGroup[];
  collapsed?: boolean;
  onNavigate?: () => void;
};

/**
 * usePathname() is request data on dynamic routes, so the active-state
 * version streams in behind Suspense; the fallback renders the same links
 * without highlighting.
 */
export function SidebarNav(props: SidebarNavProps) {
  return (
    <Suspense fallback={<SidebarNavList {...props} pathname={null} />}>
      <SidebarNavWithPath {...props} />
    </Suspense>
  );
}

function SidebarNavWithPath(props: SidebarNavProps) {
  const pathname = usePathname();
  return <SidebarNavList {...props} pathname={pathname} />;
}

/** The longest nav href that prefixes the current path wins, so
 * "/teacher/courses/new" highlights "Create Course", not "My Courses". */
export function activeHref(groups: NavGroup[], pathname: string | null): string | null {
  if (!pathname) return null;
  let best: string | null = null;
  for (const item of groups.flatMap((g) => g.items)) {
    const match = pathname === item.href || pathname.startsWith(`${item.href}/`);
    if (match && (!best || item.href.length > best.length)) best = item.href;
  }
  return best;
}

function SidebarNavList({ groups, collapsed = false, onNavigate, pathname }: SidebarNavProps & { pathname: string | null }) {
  const current = activeHref(groups, pathname);
  return (
    <div className="grid gap-5">
      {groups.map((group, gi) => (
        <div key={group.label ?? gi} className="grid gap-1">
          {group.label ? (
            collapsed ? (
              <div className="mx-auto mb-1 h-px w-6 bg-sidebar-border" aria-hidden="true" />
            ) : (
              <p className="px-3 pb-1 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground/80 uppercase">{group.label}</p>
            )
          ) : null}
          <ul className="grid gap-0.5">
            {group.items.map((item) => {
              const active = current === item.href;
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group/nav relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
                      collapsed && "justify-center px-0",
                      active
                        ? "bg-sidebar-accent text-brand-navy before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-brand-cyan"
                        : "text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-brand-navy",
                    )}
                  >
                    <Icon
                      className={cn("size-[18px] shrink-0", active ? "text-brand-blue-deep" : "text-muted-foreground group-hover/nav:text-brand-navy")}
                      aria-hidden="true"
                    />
                    <span className={cn("truncate", collapsed && "sr-only")}>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
