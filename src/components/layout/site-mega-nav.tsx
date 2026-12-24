"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type NavCategory = { name: string; slug: string };

export const COURSE_MENU = [
  { label: "Browse all courses", href: "/courses" },
  { label: "Beginner courses", href: "/courses?level=beginner" },
  { label: "Intermediate courses", href: "/courses?level=intermediate" },
  { label: "Advanced courses", href: "/courses?level=professional" },
  { label: "Live classes", href: "/courses?format=live" },
  { label: "Self-paced", href: "/courses?format=self_paced" },
  { label: "Hybrid", href: "/courses?format=hybrid" },
] as const;

export const SITE_NAV = [
  { label: "Home", href: "/" },
  { label: "Courses", href: "/courses", menu: "courses" },
  { label: "Live Classes", href: "/live-classes" },
  { label: "Learning Paths", href: "/learning-paths" },
  { label: "About Us", href: "/about" },
  { label: "Career Support", href: "/career-support" },
  { label: "Contact", href: "/contact" },
] as const;

const linkCls = (active: boolean) =>
  cn(
    "relative inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
    active ? "text-brand-blue" : "text-brand-navy-deep hover:text-brand-blue",
    active && "after:absolute after:inset-x-3 after:-bottom-[17px] after:h-0.5 after:rounded-full after:bg-brand-blue",
  );

export function SiteMegaNav({ categories }: { categories: NavCategory[] }) {
  const pathname = usePathname() ?? "/";
  const isActive = (href: string) => (href === "/" ? pathname === "/" : (pathname === href || pathname.startsWith(`${href}/`)));
  return (
    <ul className="flex items-center gap-0.5">
      {SITE_NAV.map((item) => {
        const active = isActive(item.href);
        if ("menu" in item) {
          return (
            <li key={item.label}>
              <DropdownMenu>
                <DropdownMenuTrigger className={cn(linkCls(active), "data-[popup-open]:bg-muted data-[popup-open]:text-foreground")}>
                  {item.label}
                  <ChevronDown className="size-3.5 opacity-60" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-[34rem]">
                  <div className="grid grid-cols-[1fr_1.7fr] gap-2">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Browse</DropdownMenuLabel>
                      {COURSE_MENU.map((m, i) => (
                        <DropdownMenuItem key={m.href} render={<Link href={m.href as never} />} className={i === 0 ? "font-semibold text-brand-blue-deep" : undefined}>
                          {m.label}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuGroup>
                    <DropdownMenuGroup className="border-l pl-2">
                      <DropdownMenuLabel>Categories</DropdownMenuLabel>
                      <div className="grid grid-cols-2">
                        {categories.map((c) => (
                          <DropdownMenuItem key={c.slug} render={<Link href={`/courses?category=${c.slug}` as never} />}>
                            {c.name}
                          </DropdownMenuItem>
                        ))}
                      </div>
                    </DropdownMenuGroup>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          );
        }
        return (
          <li key={item.label}>
            <Link href={item.href as never} aria-current={active ? "page" : undefined} className={linkCls(active)}>
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
