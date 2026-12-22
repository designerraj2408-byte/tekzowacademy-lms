import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageLoading } from "@/components/states/states";
import { Certificate } from "@/features/certificates/components/certificate";
import { PrintButton } from "@/features/commerce/components/print-button";
import { requirePortal } from "@/lib/auth/session";
import { publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Certificate" };

export default function CertificatePage({ params }: PageProps<"/student/certificates/[serial]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <View params={params} />
    </Suspense>
  );
}

async function View({ params }: { params: PageProps<"/student/certificates/[serial]">["params"] }) {
  const { serial } = await params;
  const access = await requirePortal("student", `/student/certificates/${serial}`);
  if (!access.ok) return null;
  if (!/^TZA-[A-Z0-9]{6,20}$/.test(serial)) notFound();
  const supabase = await createClient();
  const { data: c } = await supabase.from("certificates").select("*").eq("serial", serial).is("revoked_at", null).maybeSingle();
  if (!c) notFound();
  const site = publicEnv().NEXT_PUBLIC_SITE_URL.replace(/^https?:\/\//, "");
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/student/certificates" className="text-sm text-brand-blue-deep hover:underline">← Certificates</Link>
        <div className="flex gap-2">
          <Link href={`/verify/${c.serial}`} className="inline-flex h-9 items-center rounded-lg border px-3 text-sm font-medium hover:bg-muted">Public link</Link>
          <PrintButton label="Download PDF" />
        </div>
      </div>
      <Certificate name={c.student_name} course={c.course_title} serial={c.serial} issuedAt={c.issued_at} verifyUrl={`${site}/verify`} />
      <p className="text-xs text-muted-foreground print:hidden">Tip: in the print dialog choose “Save as PDF” and landscape layout.</p>
    </div>
  );
}
