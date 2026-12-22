import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BadgeCheck, XCircle } from "lucide-react";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = { title: "Certificate verification", robots: { index: false, follow: false } };

export default function VerifySerialPage({ params }: PageProps<"/verify/[serial]">) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-muted" aria-hidden="true" />}>
        <Result params={params} />
      </Suspense>
      <Link href="/verify" className="mt-6 inline-block text-sm text-brand-blue-deep hover:underline">Check another certificate</Link>
    </div>
  );
}

async function Result({ params }: { params: PageProps<"/verify/[serial]">["params"] }) {
  const { serial } = await params;
  const valid = /^TZA-[A-Z0-9]{6,20}$/i.test(serial);
  const { data } = valid ? await createPublicClient().rpc("verify_certificate", { _serial: serial }) : { data: null };
  const c = data?.[0];
  if (!c || c.revoked) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6">
        <XCircle className="size-8 text-destructive" aria-hidden="true" />
        <h1 className="mt-3 text-xl font-semibold">{c?.revoked ? "This certificate has been revoked" : "Certificate not found"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">ID: {serial.toUpperCase().slice(0, 24)}</p>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-success/40 bg-success/5 p-6">
      <BadgeCheck className="size-8 text-success" aria-hidden="true" />
      <h1 className="mt-3 text-xl font-semibold">Valid certificate</h1>
      <dl className="mt-4 grid gap-2 text-sm">
        <div><dt className="text-muted-foreground">Awarded to</dt><dd className="font-semibold">{c.student_name}</dd></div>
        <div><dt className="text-muted-foreground">Course</dt><dd className="font-semibold">{c.course_title}</dd></div>
        <div><dt className="text-muted-foreground">Issued</dt><dd>{new Intl.DateTimeFormat("en-IN", { dateStyle: "long" }).format(new Date(c.issued_at))}</dd></div>
        <div><dt className="text-muted-foreground">Certificate ID</dt><dd className="font-mono">{c.serial}</dd></div>
      </dl>
    </div>
  );
}
