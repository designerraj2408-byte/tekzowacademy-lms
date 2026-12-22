import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { Pill } from "@/features/admin/components/admin-parts";
import { InlineAction } from "@/features/admin/components/inline-action";
import { setMessageStatusAction } from "@/features/settings/actions";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Contact messages" };

export default function MessagesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Messages />
    </Suspense>
  );
}

async function Messages() {
  const access = await requirePortal("admin", "/admin/messages");
  if (!access.ok) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("contact_messages").select("*").neq("status", "closed").order("created_at", { ascending: false }).limit(200);
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
  return (
    <>
      <PageHeader title="Contact messages" description="Sent from the public contact page. Reply by email or phone, then close." />
      {!data?.length ? (
        <EmptyState title="No open messages" />
      ) : (
        <ul className="grid gap-3">
          {data.map((m) => (
            <li key={m.id} className="grid gap-2 rounded-xl border bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm">
                  <span className="font-semibold">{m.name}</span> · <a href={`mailto:${m.email}`} className="text-brand-blue-deep hover:underline">{m.email}</a>
                  {m.phone ? <> · <a href={`tel:${m.phone}`} className="hover:underline">{m.phone}</a></> : null}
                </p>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">{dt.format(new Date(m.created_at))}{m.status === "new" ? <Pill tone="info">New</Pill> : null}</span>
              </div>
              {m.subject ? <p className="font-medium">{m.subject}</p> : null}
              <p className="text-sm whitespace-pre-wrap">{m.message}</p>
              <div className="flex gap-2">
                {m.status === "new" ? <InlineAction action={setMessageStatusAction} fields={{ messageId: m.id, status: "read" }} label="Mark read" /> : null}
                <InlineAction action={setMessageStatusAction} fields={{ messageId: m.id, status: "closed" }} label="Close" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
