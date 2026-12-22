import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { PageLoading } from "@/components/states/states";
import { TicketThread } from "@/features/support/components/ticket-thread";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Support ticket" };

export default function TicketPage({ params }: PageProps<"/admin/support/[ticketId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Ticket params={params} />
    </Suspense>
  );
}

async function Ticket({ params }: { params: PageProps<"/admin/support/[ticketId]">["params"] }) {
  const { ticketId } = await params;
  const access = await requirePortal("admin", `/admin/support/${ticketId}`);
  if (!access.ok) return null;
  if (!z.uuid().safeParse(ticketId).success) notFound();
  const thread = await TicketThread({ ticketId, staffView: true });
  if (!thread) notFound();
  return (
    <div className="grid max-w-3xl gap-4">
      <Link href="/admin/support" className="text-sm text-brand-blue-deep hover:underline">← Support</Link>
      {thread}
    </div>
  );
}
