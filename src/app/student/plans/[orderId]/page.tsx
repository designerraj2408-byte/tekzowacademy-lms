import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { Invoice } from "@/features/commerce/components/invoice";
import { getOrder } from "@/features/commerce/queries";
import { getSiteSettings } from "@/features/settings/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Receipt" };

export default function ReceiptPage({ params }: PageProps<"/student/plans/[orderId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Receipt params={params} />
    </Suspense>
  );
}

async function Receipt({ params }: { params: PageProps<"/student/plans/[orderId]">["params"] }) {
  const { orderId } = await params;
  const access = await requirePortal("student", `/student/plans/${orderId}`);
  if (!access.ok) return null;
  if (!z.uuid().safeParse(orderId).success) notFound();
  const [order, settings] = await Promise.all([getOrder(orderId), getSiteSettings()]);
  if (!order || order.student_id !== access.user.id) notFound();
  return <Invoice order={order} contact={settings.contact} />;
}
