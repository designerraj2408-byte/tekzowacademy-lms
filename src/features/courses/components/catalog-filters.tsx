"use client";

import { useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { CatalogQuery } from "../catalog-params";
import { SORT_OPTIONS } from "../constants";

/** Search box (plain GET form; keeps current filters as hidden fields). */
export function CatalogSearch({ query }: { query: CatalogQuery }) {
  return (
    <form action="/courses" method="get" role="search" className="flex w-full gap-2">
      {(["category", "level", "format", "price", "view"] as const).map((k) =>
        query[k] ? <input key={k} type="hidden" name={k} value={query[k]} /> : null,
      )}
      {query.sort !== "newest" ? <input type="hidden" name="sort" value={query.sort} /> : null}
      <label className="relative flex-1">
        <span className="sr-only">Search courses</span>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          name="q"
          defaultValue={query.q}
          placeholder="Search by course, skill or keyword"
          maxLength={80}
          className="h-12 w-full rounded-xl border border-input bg-card pr-3 pl-11 text-[0.9375rem] shadow-card outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
        />
      </label>
      <Button type="submit" size="lg" className="h-12 rounded-xl px-6">
        Search
      </Button>
    </form>
  );
}

/** Sort dropdown; submits on change (works as a normal form without JS). */
export function SortSelect({ query }: { query: CatalogQuery }) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form ref={ref} action="/courses" method="get" className="flex items-center gap-2">
      {(["q", "category", "level", "format", "price", "view"] as const).map((k) =>
        query[k] ? <input key={k} type="hidden" name={k} value={query[k]} /> : null,
      )}
      <label htmlFor="catalog-sort" className="text-sm whitespace-nowrap text-muted-foreground">Sort by</label>
      <select
        id="catalog-sort"
        name="sort"
        defaultValue={query.sort}
        onChange={() => ref.current?.requestSubmit()}
        className="h-9 rounded-[10px] border border-input bg-card px-2.5 text-sm font-medium shadow-card outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        {Object.entries(SORT_OPTIONS).map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
      <noscript>
        <Button type="submit" size="sm" variant="outline">Apply</Button>
      </noscript>
    </form>
  );
}

/** Mobile/tablet: the facet list in a bottom-friendly drawer. */
export function MobileFilters({ activeCount, children }: { activeCount: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant="outline" className="lg:hidden" />}>
        <SlidersHorizontal aria-hidden="true" />
        Filters
        {activeCount ? <span className="grid size-5 place-items-center rounded-full bg-brand-navy text-[11px] text-white">{activeCount}</span> : null}
      </SheetTrigger>
      <SheetContent side="left" className="flex w-[20rem] flex-col gap-0 p-0">
        <div className="flex h-14 items-center justify-between border-b px-5">
          <SheetTitle className="text-base font-semibold">Filters</SheetTitle>
        </div>
        <div className="flex-1 overflow-y-auto p-5" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}>
          {children}
        </div>
        <div className="border-t p-4">
          <Button className="w-full" onClick={() => setOpen(false)}>
            <X aria-hidden="true" /> Close
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
