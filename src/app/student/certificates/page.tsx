import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Award } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { buttonVariants } from "@/components/ui/button";
import { ClaimCertificateButton } from "@/features/certificates/components/claim-button";
import { getMyCourses } from "@/features/learning/queries";
import { requirePortal } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Certificates" };

export default function CertificatesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Certificates />
    </Suspense>
  );
}

async function Certificates() {
  const access = await requirePortal("student", "/student/certificates");
  if (!access.ok) return null;
  const supabase = await createClient();
  const [{ data: certs }, courses] = await Promise.all([
    supabase.from("certificates").select("id, serial, course_id, course_title, issued_at, revoked_at").order("issued_at", { ascending: false }),
    getMyCourses(access.user.id),
  ]);
  const issued = new Set((certs ?? []).filter((c) => !c.revoked_at).map((c) => c.course_id));
  const ready = courses.filter((c) => c.progress.total > 0 && c.progress.percent === 100 && !issued.has(c.courseId));
  const inProgress = courses.filter((c) => c.progress.percent < 100 && !issued.has(c.courseId));
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });

  return (
    <>
      <PageHeader title="Certificates" description="Complete every required lesson in a course to earn its certificate." />
      <div className="grid gap-8">
        {ready.length ? (
          <section aria-labelledby="ready-title" className="grid gap-3">
            <h2 id="ready-title" className="font-semibold">Ready to claim</h2>
            {ready.map((c) => (
              <div key={c.courseId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/40 bg-success/5 p-4">
                <p className="font-medium">{c.title}</p>
                <ClaimCertificateButton courseId={c.courseId} />
              </div>
            ))}
          </section>
        ) : null}

        <section aria-labelledby="earned-title" className="grid gap-3">
          <h2 id="earned-title" className="font-semibold">Earned</h2>
          {(certs ?? []).length === 0 ? (
            <EmptyState title="No certificates yet" description="Finish a course to earn your first certificate." />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {(certs ?? []).map((c) => (
                <li key={c.id} className="flex items-start gap-3 rounded-xl border bg-card p-4">
                  <Award className="mt-0.5 size-6 shrink-0 text-brand-blue-deep" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{c.course_title}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.revoked_at ? "Revoked" : `Issued ${dt.format(new Date(c.issued_at))}`} · {c.serial}
                    </p>
                    {!c.revoked_at ? (
                      <Link href={`/student/certificates/${c.serial}`} className={cn(buttonVariants({ variant: "outline" }), "mt-3 h-8 px-3")}>
                        View &amp; download
                      </Link>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {inProgress.length ? (
          <section aria-labelledby="progress-title" className="grid gap-3">
            <h2 id="progress-title" className="font-semibold">In progress</h2>
            <ul className="grid gap-2">
              {inProgress.map((c) => (
                <li key={c.courseId} className="rounded-xl border bg-card p-4">
                  <div className="flex justify-between text-sm"><span className="font-medium">{c.title}</span><span>{c.progress.percent}%</span></div>
                  <div className="mt-2 h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-brand-blue-deep" style={{ width: `${c.progress.percent}%` }} /></div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </>
  );
}
