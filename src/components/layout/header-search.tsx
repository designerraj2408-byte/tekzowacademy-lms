import { Search } from "lucide-react";
import type { Portal } from "@/lib/permissions/roles";

const TARGET: Record<Portal, { action: string; placeholder: string }> = {
  student: { action: "/courses", placeholder: "Search for courses, topics…" },
  teacher: { action: "/courses", placeholder: "Search the course catalogue…" },
  admin: { action: "/admin/users", placeholder: "Search users by name or email…" },
};

/** Plain GET form, so it works without JavaScript. */
export function HeaderSearch({ portal }: { portal: Portal }) {
  const t = TARGET[portal];
  return (
    <form action={t.action} role="search" className="relative hidden w-full max-w-md md:block">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <label htmlFor="portal-search" className="sr-only">{t.placeholder}</label>
      <input
        id="portal-search"
        name="q"
        type="search"
        placeholder={t.placeholder}
        className="h-10 w-full rounded-full border border-transparent bg-secondary pr-4 pl-10 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus:border-brand-cyan/50 focus:bg-white focus:ring-3 focus:ring-brand-cyan/20"
      />
    </form>
  );
}
