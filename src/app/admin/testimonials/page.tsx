import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { deleteTestimonialAction } from "@/features/admin/content-actions";
import { Pill } from "@/features/admin/components/admin-parts";
import { TestimonialForm } from "@/features/admin/components/content-forms";
import { InlineAction } from "@/features/admin/components/inline-action";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Testimonials" };

export default function TestimonialsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Testimonials />
    </Suspense>
  );
}

async function Testimonials() {
  const access = await requirePortal("admin", "/admin/testimonials");
  if (!access.ok) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("testimonials").select("*").order("sort_order").order("created_at");
  const rows = data ?? [];
  return (
    <>
      <PageHeader title="Testimonials" description="Student stories shown on the home page. Only publish genuine testimonials you have permission to use." />
      <div className="grid gap-4">
        <Card title="Add a testimonial"><TestimonialForm /></Card>
        {rows.map((t) => (
          <details key={t.id} className="group surface">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
              <span className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="font-semibold">{t.name}</span>
                {t.course_title ? <span className="text-xs text-muted-foreground">{t.course_title}</span> : null}
                {t.is_published ? <Pill tone="success">Published</Pill> : <Pill>Hidden</Pill>}
              </span>
              <span className="text-sm text-muted-foreground"><span className="group-open:hidden">Edit</span><span className="hidden group-open:inline">Close</span></span>
            </summary>
            <div className="grid gap-4 border-t px-5 py-4">
              <TestimonialForm t={t} />
              <div className="border-t pt-3">
                <InlineAction action={deleteTestimonialAction} fields={{ testimonialId: t.id }} label="Delete testimonial" variant="destructive" confirm={`Delete the testimonial from ${t.name}? This can't be undone.`} />
              </div>
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
