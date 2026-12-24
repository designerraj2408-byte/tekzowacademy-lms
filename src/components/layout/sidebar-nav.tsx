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
              <p className="px-3 pb-1 text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">{group.label}</p>
            )
          ) : gi > 0 ? (
            <div className={cn("mb-3 h-px bg-sidebar-border", collapsed ? "mx-auto w-6" : "mx-3")} aria-hidden="true" />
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
                      "group/nav relative flex h-11 items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition-all duration-200 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
                      collapsed && "justify-center px-0",
                      active
                        ? "bg-brand-gradient text-white shadow-[0_8px_20px_-8px_rgb(10_108_255/0.9)]"
                        : "text-sidebar-foreground hover:translate-x-0.5 hover:bg-sidebar-accent hover:text-white",
                    )}
                  >
                    <Icon
                      className={cn("size-[18px] shrink-0 transition-transform group-hover/nav:scale-110", active ? "text-white" : "text-white/70 group-hover/nav:text-brand-cyan")}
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
