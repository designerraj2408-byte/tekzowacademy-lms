"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { signOutAction } from "@/features/auth/actions";
import { cn } from "@/lib/utils";
import type { Portal } from "@/lib/permissions/roles";
import { BrandMark } from "./brand-mark";
import { HeaderSearch } from "./header-search";
import { SidebarPromo, SidebarWave } from "./sidebar-extras";
import { PORTAL_NAV } from "./nav-config";
import { SidebarNav } from "./sidebar-nav";

function SignOutButton({ collapsed = false }: { collapsed?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      onClick={() => start(() => signOutAction())}
      disabled={pending}
      title={collapsed ? "Log out" : undefined}
      className={cn(
        "flex h-10 w-full items-center gap-3 rounded-[10px] px-3 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-white/5 hover:text-white focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none disabled:opacity-60",
        collapsed && "justify-center px-0",
      )}
    >
      <LogOut className="size-[18px] shrink-0" aria-hidden="true" />
      <span className={cn(collapsed && "sr-only")}>{pending ? "Logging out…" : "Log out"}</span>
    </button>
  );
}

/**
 * Desktop: light, collapsible sidebar with grouped navigation + top bar.
 * Tablet/mobile: compact top bar with a slide-in drawer.
 */
export function PortalShell({ portal, userMenu, children }: { portal: Portal; userMenu: React.ReactNode; children: React.ReactNode }) {
  const nav = PORTAL_NAV[portal];
  const home = `/${portal}/dashboard`;
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-dvh">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col overflow-hidden bg-sidebar bg-gradient-to-b from-[#14234B] to-[#101B3D] transition-[width] duration-200 lg:flex in-data-[focus=true]:lg:hidden",
          collapsed ? "w-[4.5rem]" : "w-64",
        )}
      >
        <div className={cn("flex h-16 shrink-0 items-center", collapsed ? "justify-center" : "px-5")}>
          {collapsed ? (
            <Link href={home} aria-label="Tekzow Academy home" className="rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              <Image src="/brand/logo-mark.png" alt="" width={32} height={32} className="size-8" />
            </Link>
          ) : (
            <BrandMark href={home} inverted className="[&_img]:h-5!" />
          )}
        </div>
        {!collapsed ? (
          <div className="px-5 pb-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-2.5 py-0.5 text-[11px] font-semibold text-white/70">
              <span className="size-1.5 rounded-full bg-brand-cyan" aria-hidden="true" />
              {nav.title} workspace
            </span>
          </div>
        ) : null}
        <nav aria-label={`${nav.title} navigation`} className="relative z-10 flex-1 overflow-y-auto px-3 py-2 [scrollbar-color:rgb(255_255_255/0.15)_transparent] [scrollbar-width:thin]">
          <SidebarNav groups={nav.groups} collapsed={collapsed} />
          {!collapsed ? <div className="mt-6 mb-2"><SidebarPromo portal={portal} /></div> : null}
        </nav>
        <SidebarWave />
        <div className="relative z-10 grid gap-0.5 border-t border-sidebar-border p-3">
          <SignOutButton collapsed={collapsed} />
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className={cn(
              "flex h-10 w-full items-center gap-3 rounded-[10px] px-3 text-sm font-medium text-white/55 transition-colors hover:bg-sidebar-accent hover:text-white focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
              collapsed && "justify-center px-0",
            )}
          >
            {collapsed ? <PanelLeftOpen className="size-[18px]" aria-hidden="true" /> : <><PanelLeftClose className="size-[18px]" aria-hidden="true" />Collapse</>}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon" className="-ml-1 lg:hidden in-data-[focus=true]:lg:inline-flex" aria-label="Open navigation" />}>
              <Menu aria-hidden="true" />
            </SheetTrigger>
            <SheetContent side="left" className="flex w-[18rem] flex-col gap-0 border-none bg-gradient-to-b from-[#14234B] to-[#101B3D] p-0 text-white [&_[data-slot=sheet-close]]:text-white/70 [&_[data-slot=sheet-close]]:hover:bg-white/10 [&_[data-slot=sheet-close]]:hover:text-white">
              <SheetTitle className="sr-only">{nav.title} navigation</SheetTitle>
              <div className="flex h-16 shrink-0 items-center px-5">
                <BrandMark href={home} inverted className="[&_img]:h-5!" />
              </div>
              <nav aria-label={`${nav.title} navigation`} className="flex-1 overflow-y-auto px-3 pb-4">
                <SidebarNav groups={nav.groups} onNavigate={() => setDrawerOpen(false)} />
                <div className="mt-6"><SidebarPromo portal={portal} onNavigate={() => setDrawerOpen(false)} /></div>
              </nav>
              <div className="border-t border-sidebar-border p-3">
                <SignOutButton />
              </div>
            </SheetContent>
          </Sheet>
          <div className="min-w-0 lg:hidden in-data-[focus=true]:lg:block">
            <BrandMark href={home} className="[&_img]:h-5" />
          </div>
          <div className="hidden flex-1 lg:block in-data-[focus=true]:lg:hidden">
            <HeaderSearch portal={portal} />
          </div>
          <div className="ml-auto flex items-center gap-1.5">{userMenu}</div>
        </header>
        <main id="main" className="animate-in-fade mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 in-data-[focus=true]:max-w-[1600px] in-data-[focus=true]:lg:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
