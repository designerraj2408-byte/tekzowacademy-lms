import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/states/states";
import { catalogHref, parseCatalogParams, type CatalogQuery } from "@/features/courses/catalog-params";
import { CatalogFilters } from "@/features/courses/components/catalog-filters";
import { CourseCard } from "@/features/courses/components/course-card";
import { Pagination } from "@/features/courses/components/pagination";
import { LEVEL_TABS } from "@/features/courses/constants";
import { getActiveCategories, searchCatalog } from "@/features/courses/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Courses",
  description: "Browse Tekzow Academy courses by category, level, format and price.",
  alternates: { canonical: "/courses" },
};

export default function CoursesPage({ searchParams }: PageProps<"/courses">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="text-3xl font-semibold tracking-tight">Courses</h1>
      <p className="mt-2 text-muted-foreground">Find a course by skill, category or level.</p>
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Catalog({ searchParams }: { searchParams: PageProps<"/courses">["searchParams"] }) {
  const query = parseCatalogParams(await searchParams);
  const [categories, result] = await Promise.all([getActiveCategories(), searchCatalog(query)]);
  const hasFilters = Boolean(query.q || query.category || query.level || query.format || query.price);

  return (
    <>
      <div className="mt-6 rounded-xl border bg-card p-4 sm:p-5">
        <CatalogFilters query={query} categories={categories} />
      </div>

      <LevelTabs query={query} />

      <div className="mt-6 flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {result.total === 1 ? "1 course" : `${result.total} courses`}
          {query.q ? <> for &ldquo;{query.q}&rdquo;</> : null}
        </p>
        {hasFilters ? (
          <Link href="/courses" className="text-sm font-medium text-brand-blue-deep hover:underline">
            Clear filters
          </Link>
        ) : null}
      </div>

      {result.courses.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={SearchX}
          title={hasFilters ? "No courses match your filters" : "No courses published yet"}
          description={hasFilters ? "Try a different keyword or remove a filter." : "Check back soon for new courses."}
        />
      ) : (
        <div className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {result.courses.map((c, i) => (
            <CourseCard key={c.id} course={c} priority={i < 3} />
          ))}
        </div>
      )}

      <Pagination query={query} pageCount={result.pageCount} />
    </>
  );
}

function LevelTabs({ query }: { query: CatalogQuery }) {
  return (
    <nav aria-label="Course level" className="mt-6 -mx-4 overflow-x-auto px-4">
      <ul className="flex gap-2">
        {LEVEL_TABS.map((tab) => {
          const active = (query.level ?? "all") === tab.value;
          return (
            <li key={tab.value}>
              <Link
                href={catalogHref({ ...query, level: tab.value === "all" ? undefined : tab.value, page: 1 })}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  active ? "border-brand-navy bg-brand-navy text-white" : "bg-white hover:bg-muted",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function CatalogSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="mt-6 h-36 animate-pulse rounded-xl bg-muted" />
      <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-80 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    </div>
  );
}
