import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { Card } from "@/features/teaching/components/form-kit";
import { PricingForm } from "@/features/teaching/components/pricing-form";
import { getCourseForEditing, getPricingForEditing } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Pricing" };

export default function PricingPage({ params }: PageProps<"/teacher/courses/[courseId]/pricing">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Pricing params={params} />
    </Suspense>
  );
}

async function Pricing({ params }: { params: PageProps<"/teacher/courses/[courseId]/pricing">["params"] }) {
  const { courseId } = await params;
  if (!z.uuid().safeParse(courseId).success) notFound();
  const access = await requirePortal("teacher", `/teacher/courses/${courseId}/pricing`);
  if (!access.ok) return null;
  const [course, pricing] = await Promise.all([getCourseForEditing(courseId), getPricingForEditing(courseId)]);
  if (!course) notFound();
  const isAdmin = access.user.roles.includes("admin") || access.user.roles.includes("super_admin");
  return (
    <div className="max-w-2xl">
      <Card title="Pricing" description="Prices are in Indian rupees. Online payments will be switched on later; until then paid courses show 'Enroll now' but checkout is not available.">
        <PricingForm courseId={courseId} pricing={pricing} locked={course.status === "published" && !isAdmin} />
      </Card>
    </div>
  );
}
