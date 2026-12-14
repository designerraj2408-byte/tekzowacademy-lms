"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { NavItem } from "./nav-config";

type SidebarNavProps = {
  items: NavItem[];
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

function SidebarNavList({
  items,
  collapsed = false,
  onNavigate,
  pathname,
}: SidebarNavProps & { pathname: string | null }) {

  return (
    <ul className="grid gap-1">
      {items.map((item) => {
        const active = pathname !== null && (pathname === item.href || pathname.startsWith(`${item.href}/`));
        const Icon = item.icon;
        const content = (
          <>
            <Icon className="size-4.5 shrink-0" aria-hidden="true" />
            <span className={cn("truncate", collapsed && "sr-only")}>{item.label}</span>
            {item.comingSoon && !collapsed ? (
              <span className="ml-auto rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/60">
                Soon
              </span>
            ) : null}
          </>
        );
        const base = cn(
          "flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
          collapsed && "justify-center px-0",
        );

        return (
          <li key={item.href}>
            {item.comingSoon ? (
              <span
                aria-disabled="true"
                title={collapsed ? `${item.label} (coming soon)` : undefined}
                className={cn(base, "cursor-not-allowed text-sidebar-foreground/45")}
              >
                {content}
              </span>
            ) : (
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  base,
                  "focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
                  active
                    ? "bg-sidebar-accent text-white before:absolute before:-ml-3 before:h-5 before:w-1 before:rounded-full before:bg-sidebar-primary"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-white",
                )}
              >
                {content}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
