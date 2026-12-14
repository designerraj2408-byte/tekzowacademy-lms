"use client";

import { useState } from "react";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { Portal } from "@/lib/permissions/roles";
import { BrandMark } from "./brand-mark";
import { PORTAL_NAV } from "./nav-config";
import { SidebarNav } from "./sidebar-nav";

/**
 * Desktop: fixed, collapsible navy sidebar + top utility bar.
 * Mobile: compact top bar with a drawer for navigation.
 */
export function PortalShell({
  portal,
  userMenu,
  children,
}: {
  portal: Portal;
  userMenu: React.ReactNode;
  children: React.ReactNode;
}) {
  const nav = PORTAL_NAV[portal];
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-dvh">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex",
          collapsed ? "w-[4.5rem]" : "w-64",
        )}
      >
        <div className={cn("flex h-16 items-center", collapsed ? "justify-center" : "px-5")}>
          {collapsed ? (
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center rounded-lg bg-brand-cyan text-sm font-bold text-brand-navy"
            >
              T
            </span>
          ) : (
            <BrandMark inverted href={`/${portal}/dashboard`} />
          )}
        </div>
        <nav aria-label={`${nav.title} navigation`} className="flex-1 overflow-y-auto px-3 py-2">
          {!collapsed ? (
            <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-sidebar-foreground/50 uppercase">
              {nav.title} portal
            </p>
          ) : null}
          <SidebarNav items={nav.items} collapsed={collapsed} />
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className={cn(
              "flex h-9 w-full items-center gap-3 rounded-lg px-3 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-white focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
              collapsed && "justify-center px-0",
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4.5" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="size-4.5" aria-hidden="true" />
                Collapse
              </>
            )}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-white/95 px-4 backdrop-blur sm:px-6">
          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetTrigger
              render={<Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" />}
            >
              <Menu aria-hidden="true" />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground">
              <SheetTitle className="sr-only">{nav.title} navigation</SheetTitle>
              <div className="flex h-16 items-center px-5">
                <BrandMark inverted href={`/${portal}/dashboard`} />
              </div>
              <nav aria-label={`${nav.title} navigation`} className="px-3 pb-6">
                <SidebarNav items={nav.items} onNavigate={() => setDrawerOpen(false)} />
              </nav>
            </SheetContent>
          </Sheet>
          <div className="lg:hidden">
            <BrandMark href={`/${portal}/dashboard`} />
          </div>
          <div className="ml-auto flex items-center gap-2">{userMenu}</div>
        </header>
        <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
