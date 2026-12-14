"use client";

import { useRef } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CatalogQuery } from "../catalog-params";
import { FORMATS, FORMAT_LABEL, PRICE_RANGES, SORT_OPTIONS } from "../constants";

type Category = { slug: string; name: string };

const selectClass =
  "h-10 w-full rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Plain GET form, so filtering works without JavaScript. With JS, changing a
 * select submits immediately.
 */
export function CatalogFilters({ query, categories }: { query: CatalogQuery; categories: Category[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const submit = () => formRef.current?.requestSubmit();

  return (
    <form ref={formRef} action="/courses" method="get" role="search" className="grid gap-3">
      {query.level ? <input type="hidden" name="level" value={query.level} /> : null}
      <div className="flex gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Search courses</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            name="q"
            defaultValue={query.q}
            placeholder="Search by course, skill or keyword"
            maxLength={80}
            className="h-11 w-full rounded-lg border border-input bg-white pr-3 pl-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </label>
        <Button type="submit" size="lg" className="h-11 px-5">
          Search
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid gap-1 text-xs font-medium text-muted-foreground">
          Category
          <select name="category" defaultValue={query.category ?? ""} onChange={submit} className={selectClass}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-medium text-muted-foreground">
          Format
          <select name="format" defaultValue={query.format ?? ""} onChange={submit} className={selectClass}>
            <option value="">Any format</option>
            {FORMATS.map((f) => (
              <option key={f} value={f}>
                {FORMAT_LABEL[f]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-medium text-muted-foreground">
          Price
          <select name="price" defaultValue={query.price ?? ""} onChange={submit} className={selectClass}>
            <option value="">Any price</option>
            {Object.entries(PRICE_RANGES).map(([value, r]) => (
              <option key={value} value={value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-medium text-muted-foreground">
          Sort by
          <select name="sort" defaultValue={query.sort} onChange={submit} className={selectClass}>
            {Object.entries(SORT_OPTIONS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </form>
  );
}
