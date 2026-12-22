import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { Pill, TableWrap, td, th } from "@/features/admin/components/admin-parts";
import { InlineAction } from "@/features/admin/components/inline-action";
import { setCertificateRevokedAction } from "@/features/certificates/actions";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Certificates" };

export default function AdminCertificatesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <List />
    </Suspense>
  );
}

async function List() {
  const access = await requirePortal("admin", "/admin/certificates");
  if (!access.ok) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("certificates").select("*").order("issued_at", { ascending: false }).limit(200);
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });
  return (
    <>
      <PageHeader title="Certificates" description="Certificates issued to students. Revoked ones fail public verification." />
      {!data?.length ? (
        <EmptyState title="No certificates issued yet" />
      ) : (
        <TableWrap label="Certificates">
          <thead>
            <tr><th className={th}>ID</th><th className={th}>Student</th><th className={th}>Course</th><th className={th}>Issued</th><th className={th}>Status</th><th className={th}><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id}>
                <td className={td}><Link href={`/verify/${c.serial}`} className="font-mono text-brand-blue-deep hover:underline">{c.serial}</Link></td>
                <td className={td}>{c.student_name}</td>
                <td className={td}>{c.course_title}</td>
                <td className={`${td} whitespace-nowrap`}>{dt.format(new Date(c.issued_at))}</td>
                <td className={td}>{c.revoked_at ? <Pill tone="destructive">Revoked</Pill> : <Pill tone="success">Valid</Pill>}</td>
                <td className={td}>
                  <InlineAction
                    action={setCertificateRevokedAction}
                    fields={{ certificateId: c.id, revoked: c.revoked_at ? "0" : "1" }}
                    label={c.revoked_at ? "Restore" : "Revoke"}
                    variant={c.revoked_at ? "outline" : "destructive"}
                    confirm={c.revoked_at ? undefined : `Revoke ${c.serial}?`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}
