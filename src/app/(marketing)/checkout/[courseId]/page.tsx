import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { PriceTag } from "@/features/courses/components/price-tag";
import { getCheckoutCourse } from "@/features/courses/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { CheckoutPanel } from "@/features/payments/components/checkout-panel";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default function CheckoutPage({ params }: PageProps<"/checkout/[courseId]">) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Checkout</h1>
      <Suspense fallback={<div className="mt-6 h-48 animate-pulse rounded-xl bg-muted" aria-hidden="true" />}>
        <CheckoutSummary params={params} />
      </Suspense>
    </div>
  );
}

async function CheckoutSummary({ params }: { params: PageProps<"/checkout/[courseId]">["params"] }) {
  const { courseId } = await params;
  if (!z.uuid().safeParse(courseId).success) notFound();

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/checkout/${courseId}`)}`);

  const course = await getCheckoutCourse(courseId);
  if (!course) notFound();

  const { data: enrolled } = await (await createClient()).rpc("has_active_enrollment", { _course_id: course.id });
  if (enrolled) redirect(`/student/courses`);
  const { data: q, error } = await createAdminClient().rpc("quote_course", {
    _student_id: user.id,
    _course_id: course.id,
    _coupon_code: null,
  });
  const quote = q?.[0]
    ? { subtotal: q[0].subtotal_minor, discount: q[0].discount_minor, total: q[0].total_minor, currency: q[0].currency }
    : null;
  const quoteError = error?.code === "P0001" ? error.message : "This course can't be purchased right now.";

  return (
    <div className="mt-6 rounded-xl border bg-card p-6">
      <p className="text-xs font-medium text-muted-foreground">{course.category_name}</p>
      <h2 className="mt-1 text-lg font-semibold">{course.title}</h2>
      <div className="mt-4 border-t pt-4">
        <PriceTag size="lg" priceMinor={course.price_minor} saleMinor={course.sale_price_minor} currency={course.currency} />
      </div>
      <div className="mt-6 border-t pt-6">
        {quote ? (
          <CheckoutPanel courseId={course.id} initial={quote} />
        ) : (
          <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">{quoteError}</p>
        )}
      </div>
      <Link href={`/courses/${course.slug}`} className="mt-4 inline-block text-sm font-medium text-brand-blue-deep hover:underline">
        Back to course
      </Link>
    </div>
  );
}
