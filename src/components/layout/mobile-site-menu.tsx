"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronDown, Menu } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { BrandMark } from "./brand-mark";
import { COURSE_MENU, SITE_NAV, type NavCategory } from "./site-mega-nav";

export function MobileSiteMenu({ categories }: { categories: NavCategory[] }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant="ghost" size="icon" className="-mr-1 lg:hidden" aria-label="Open menu" />}>
        <Menu aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="right" className="flex w-[20rem] flex-col gap-0 p-0">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <div className="flex h-16 shrink-0 items-center border-b px-5">
          <BrandMark />
        </div>
        <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="grid gap-0.5">
            {[...SITE_NAV, { label: "Career Support", href: "/career-support" } as const].map((item) => {
              if ("menu" in item) {
                const sub: { label: string; href: string }[] = [...COURSE_MENU.slice(0, 5), ...categories.map((c) => ({ label: c.name, href: `/courses?category=${c.slug}` }))];
                const isOpen = expanded === item.menu;
                return (
                  <li key={item.label}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpanded(isOpen ? null : item.menu)}
                      className="flex h-11 w-full items-center justify-between rounded-lg px-3 text-[0.9375rem] font-medium hover:bg-muted"
                    >
                      {item.label}
                      <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
                    </button>
                    {isOpen ? (
                      <ul className="mb-1 ml-3 grid gap-0.5 border-l pl-2">
                        {sub.map((s) => (
                          <li key={s.href}>
                            <Link href={s.href as never} onClick={close} className="flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
                              {s.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                );
              }
              return (
                <li key={item.label}>
                  <Link href={item.href as never} onClick={close} className="flex h-11 items-center justify-between rounded-lg px-3 text-[0.9375rem] font-medium hover:bg-muted">
                    {item.label}
                    <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="grid gap-2 border-t p-4">
          <Link href="/register" onClick={close} className={cn(buttonVariants({ size: "lg" }), "w-full")}>Sign up</Link>
          <Link href="/login" onClick={close} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}>Log in</Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}
