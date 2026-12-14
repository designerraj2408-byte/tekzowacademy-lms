import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { deleteCategoryAction } from "@/features/admin/actions";
import { Pill } from "@/features/admin/components/admin-parts";
import { CategoryForm } from "@/features/admin/components/category-form";
import { InlineAction } from "@/features/admin/components/inline-action";
import { listCategoriesAdmin } from "@/features/admin/queries";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Categories />
    </Suspense>
  );
}

async function Categories() {
  const access = await requirePortal("admin", "/admin/categories");
  if (!access.ok) return null;
  const categories = await listCategoriesAdmin();

  return (
    <>
      <PageHeader title="Categories" description="Shown on the home page and as catalogue filters, in sort order." />
      <div className="grid gap-4">
        <Card title="New category">
          <CategoryForm />
        </Card>
        {categories.map((c) => (
          <details key={c.id} className="group rounded-xl border bg-card">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{c.name}</span>
                <span className="text-xs text-muted-foreground">/{c.slug}</span>
                {c.is_active ? <Pill tone="success">Visible</Pill> : <Pill>Hidden</Pill>}
              </span>
              <span className="text-sm text-muted-foreground">
                {c.courseCount} {c.courseCount === 1 ? "course" : "courses"} · <span className="group-open:hidden">Edit</span>
                <span className="hidden group-open:inline">Close</span>
              </span>
            </summary>
            <div className="grid gap-4 border-t px-5 py-4">
              <CategoryForm category={c} />
              <div className="border-t pt-3">
                {c.courseCount === 0 ? (
                  <InlineAction
                    action={deleteCategoryAction}
                    fields={{ categoryId: c.id }}
                    label="Delete category"
                    variant="destructive"
                    confirm={`Delete "${c.name}"? This can't be undone.`}
                  />
                ) : (
                  <p className="text-xs text-muted-foreground">Categories with courses can&apos;t be deleted. Hide it instead, or move its courses first.</p>
                )}
              </div>
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
