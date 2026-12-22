"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Menu } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { BrandMark } from "./brand-mark";

export function MobileSiteMenu({ items }: { items: { label: string; href: string }[] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant="ghost" size="icon" className="-mr-1 md:hidden" aria-label="Open menu" />}>
        <Menu aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="right" className="flex w-[19rem] flex-col gap-0 p-0">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <div className="flex h-16 items-center border-b px-5">
          <BrandMark className="[&_img]:h-5" />
        </div>
        <nav aria-label="Main" className="flex-1 px-3 py-4">
          <ul className="grid gap-0.5">
            {items.map((item) => (
              <li key={item.href}>
                <Link href={item.href as never} onClick={close} className="flex h-11 items-center justify-between rounded-lg px-3 text-[0.9375rem] font-medium hover:bg-muted">
                  {item.label}
                  <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="grid gap-2 border-t p-4">
          <Link href="/register" onClick={close} className={cn(buttonVariants({ size: "lg" }), "w-full")}>Get started</Link>
          <Link href="/login" onClick={close} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}>Log in</Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}
