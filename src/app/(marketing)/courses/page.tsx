import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RecentlyViewed } from "@/features/wishlist/components/recently-viewed";
import { Check, LayoutGrid, List, SearchX } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/states/states";
import { catalogHref, parseCatalogParams, type CatalogQuery } from "@/features/courses/catalog-params";
import { CatalogSearch, MobileFilters, SortSelect } from "@/features/courses/components/catalog-filters";
import { CourseCard, CourseCardSkeleton } from "@/features/courses/components/course-card";
import { Pagination } from "@/features/courses/components/pagination";
import { FORMATS, FORMAT_LABEL, LEVELS, LEVEL_LABEL, PRICE_RANGES } from "@/features/courses/constants";
import { getActiveCategories, searchCatalog } from "@/features/courses/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Courses",
  description: "Browse Tekzow Academy courses by category, level, format and price.",
  alternates: { canonical: "/courses" },
};

export default function CoursesPage({ searchParams }: PageProps<"/courses">) {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b bg-[#eaf4ff]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/courses-banner.webp" alt="" className="absolute inset-0 -z-10 size-full object-cover object-right opacity-30 sm:opacity-100" />
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <p className="inline-flex rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-blue-deep shadow-card">Course catalogue</p>
          <h1 className="mt-4 text-[2.125rem] leading-tight font-bold text-brand-navy-deep sm:text-[2.75rem]">Explore <span className="text-brand-blue">Courses</span></h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">Career-focused programmes in development, design, security and marketing. Filter by what matters to you.</p>
          <div className="mt-6 max-w-2xl">
            <Suspense fallback={<div className="h-12 animate-pulse rounded-xl bg-muted" />}>
              <SearchSlot searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <RecentlyViewed />
        <Suspense fallback={<CatalogSkeleton />}>
          <Catalog searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function SearchSlot({ searchParams }: { searchParams: PageProps<"/courses">["searchParams"] }) {
  return <CatalogSearch query={parseCatalogParams(await searchParams)} />;
}

type Category = { slug: string; name: string };

function FacetGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-1">
      <legend className="mb-2 text-xs font-semibold tracking-[0.08em] text-muted-foreground uppercase">{title}</legend>
      {children}
    </fieldset>
  );
}

function FacetLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href as never}
      aria-current={active ? "true" : undefined}
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
        active ? "bg-accent font-medium text-brand-navy" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <span className={cn("grid size-4 shrink-0 place-items-center rounded-[5px] border", active ? "border-brand-blue-deep bg-brand-blue-deep text-white" : "border-input bg-card")} aria-hidden="true">
        {active ? <Check className="size-3" strokeWidth={3} /> : null}
      </span>
      {children}
    </Link>
  );
}

function Facets({ query, categories }: { query: CatalogQuery; categories: Category[] }) {
  const base = { ...query, page: 1 };
  return (
    <div className="grid gap-7">
      <FacetGroup title="Category">
        <FacetLink href={catalogHref({ ...base, category: undefined })} active={!query.category}>All categories</FacetLink>
        {categories.map((c) => (
          <FacetLink key={c.slug} href={catalogHref({ ...base, category: query.category === c.slug ? undefined : c.slug })} active={query.category === c.slug}>
            {c.name}
          </FacetLink>
        ))}
      </FacetGroup>
      <FacetGroup title="Level">
        {LEVELS.map((l) => (
          <FacetLink key={l} href={catalogHref({ ...base, level: query.level === l ? undefined : l })} active={query.level === l}>
            {LEVEL_LABEL[l]}
          </FacetLink>
        ))}
      </FacetGroup>
      <FacetGroup title="Format">
        {FORMATS.map((f) => (
          <FacetLink key={f} href={catalogHref({ ...base, format: query.format === f ? undefined : f })} active={query.format === f}>
            {FORMAT_LABEL[f]}
          </FacetLink>
        ))}
      </FacetGroup>
      <FacetGroup title="Price">
        {Object.entries(PRICE_RANGES).map(([value, r]) => (
          <FacetLink key={value} href={catalogHref({ ...base, price: query.price === value ? undefined : (value as CatalogQuery["price"]) })} active={query.price === value}>
            {r.label}
          </FacetLink>
        ))}
      </FacetGroup>
    </div>
  );
}

async function Catalog({ searchParams }: { searchParams: PageProps<"/courses">["searchParams"] }) {
  const query = parseCatalogParams(await searchParams);
  const [categories, result] = await Promise.all([getActiveCategories(), searchCatalog(query)]);
  const activeCount = [query.category, query.level, query.format, query.price].filter(Boolean).length;
  const hasFilters = Boolean(query.q) || activeCount > 0;
  const list = query.view === "list";
  const chips = [
    query.q ? { label: `“${query.q}”`, href: catalogHref({ ...query, q: "", page: 1 }) } : null,
    query.category ? { label: categories.find((c) => c.slug === query.category)?.name ?? query.category, href: catalogHref({ ...query, category: undefined, page: 1 }) } : null,
    query.level ? { label: LEVEL_LABEL[query.level], href: catalogHref({ ...query, level: undefined, page: 1 }) } : null,
    query.format ? { label: FORMAT_LABEL[query.format], href: catalogHref({ ...query, format: undefined, page: 1 }) } : null,
    query.price ? { label: PRICE_RANGES[query.price].label, href: catalogHref({ ...query, price: undefined, page: 1 }) } : null,
  ].filter((c): c is { label: string; href: string } => c !== null);

  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_1fr]">
      <aside aria-label="Filters" className="hidden lg:block">
        <div className="sticky top-24">
          <Facets query={query} categories={categories} />
        </div>
      </aside>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <MobileFilters activeCount={activeCount}>
              <Facets query={query} categories={categories} />
            </MobileFilters>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              <span className="font-semibold text-foreground">{result.total}</span> {result.total === 1 ? "course" : "courses"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <SortSelect query={query} />
            <div className="hidden rounded-[10px] border bg-card p-0.5 shadow-card sm:flex" role="group" aria-label="Layout">
              <Link href={catalogHref({ ...query, view: undefined }) as never} aria-label="Grid view" aria-current={!list ? "true" : undefined} className={cn("grid size-8 place-items-center rounded-lg", !list ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}>
                <LayoutGrid className="size-4" aria-hidden="true" />
              </Link>
              <Link href={catalogHref({ ...query, view: "list" }) as never} aria-label="List view" aria-current={list ? "true" : undefined} className={cn("grid size-8 place-items-center rounded-lg", list ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}>
                <List className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {chips.length ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <Link key={c.label} href={c.href as never} className="inline-flex h-7 items-center gap-1.5 rounded-full border bg-card pr-2 pl-3 text-xs font-medium text-foreground hover:bg-muted">
                {c.label} <span aria-hidden="true" className="text-muted-foreground">×</span>
                <span className="sr-only">Remove filter</span>
              </Link>
            ))}
            <Link href="/courses" className="text-xs font-medium text-brand-blue-deep hover:text-brand-navy">Clear all</Link>
          </div>
        ) : null}

        {result.courses.length === 0 ? (
          <EmptyState
            className="mt-6"
            icon={SearchX}
            title={hasFilters ? "No courses match your filters" : "No courses published yet"}
            description={hasFilters ? "Try a different keyword or remove a filter." : "Check back soon for new courses."}
            action={hasFilters ? <Link href="/courses" className={buttonVariants({ variant: "outline" })}>Clear filters</Link> : undefined}
          />
        ) : list ? (
          <div className="mt-6 grid gap-4">
            {result.courses.map((c, i) => <CourseCard key={c.id} course={c} layout="list" priority={i < 2} />)}
          </div>
        ) : (
          <div className="stagger mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {result.courses.map((c, i) => <CourseCard key={c.id} course={c} priority={i < 3} />)}
          </div>
        )}

        <Pagination query={query} pageCount={result.pageCount} />
      </div>
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_1fr]" aria-hidden="true">
      <div className="hidden gap-2 lg:grid">
        {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-8 animate-pulse rounded-lg bg-muted" />)}
      </div>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <CourseCardSkeleton key={i} />)}
      </div>
    </div>
  );
}
