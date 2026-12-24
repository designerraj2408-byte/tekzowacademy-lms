import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Award, BookOpenCheck, CalendarDays, Download, Hash, Loader, ShieldCheck, Trophy } from "lucide-react";
import { PageBanner, PromoBanner, StatCard } from "@/components/layout/dashboard-parts";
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
  const [{ data }, courses] = await Promise.all([
    supabase.from("certificates").select("id, serial, course_id, course_title, issued_at, revoked_at").eq("student_id", access.user.id).order("issued_at", { ascending: false }),
    getMyCourses(access.user.id),
  ]);
  const certs = data ?? [];
  const valid = certs.filter((c) => !c.revoked_at);
  const issued = new Set(valid.map((c) => c.course_id));
  const ready = courses.filter((c) => c.progress.total > 0 && c.progress.percent === 100 && !issued.has(c.courseId));
  const inProgress = courses.filter((c) => c.progress.percent < 100 && !issued.has(c.courseId));
  const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

  return (
    <>
      <PageBanner
        crumb="Certificates"
        title="Your Achievements,"
        accent="Your Future"
        description="View and download your certificates of completion. Show your skills, prove your progress."
        art="/brand/art/student-certificate.webp"
        aside={<Image src="/brand/art/certificate.webp" alt="" width={900} height={600} sizes="272px" className="animate-float w-full" />}
        stats={
          <>
            <StatCard label="Certificates earned" value={valid.length} icon={Award} tone="blue" />
            <StatCard label="Ready to claim" value={ready.length} icon={Trophy} tone="amber" />
            <StatCard label="Courses completed" value={courses.filter((c) => c.progress.total > 0 && c.progress.percent === 100).length} icon={BookOpenCheck} tone="green" />
            <StatCard label="In progress" value={inProgress.length} icon={Loader} tone="purple" />
          </>
        }
      />
      <div className="grid gap-8">
        {ready.length ? (
          <section aria-labelledby="ready-title" className="grid gap-3">
            <h2 id="ready-title" className="text-lg font-bold text-brand-navy-deep">Ready to Claim</h2>
            {ready.map((c) => (
              <div key={c.courseId} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-success/40 bg-success/5 p-5">
                <p className="font-semibold">{c.title}</p>
                <ClaimCertificateButton courseId={c.courseId} />
              </div>
            ))}
          </section>
        ) : null}

        <section aria-labelledby="earned-title">
          <h2 id="earned-title" className="mb-4 text-lg font-bold text-brand-navy-deep">Your Certificates</h2>
          {certs.length === 0 ? (
            <EmptyState art="courses" title="No certificates yet" description="Complete every required lesson in a course to earn its certificate." />
          ) : (
            <ul className="stagger grid gap-5 2xl:grid-cols-2">
              {certs.map((c) => (
                <li key={c.id} className="surface hover-lift flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:gap-4">
                  <div className={cn("relative grid aspect-[16/11] shrink-0 place-content-center sm:w-72 overflow-hidden rounded-xl border bg-[radial-gradient(circle_at_100%_0%,#0a6cff_0_18%,#cfe5ff_18.5%_24%,transparent_24.5%),radial-gradient(circle_at_0%_100%,#04103f_0_16%,#cfe5ff_16.5%_22%,transparent_22.5%)] px-8 text-center", c.revoked_at && "opacity-50 grayscale")} aria-hidden="true">
                    <p className="text-[10px] font-semibold tracking-[0.2em] text-brand-blue uppercase">Certificate of completion</p>
                    <p className="mt-2 text-base font-bold text-brand-navy-deep">{access.user.fullName}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{c.course_title}</p>
                    <Award className="mx-auto mt-2 size-7 text-amber-500" />
                  </div>
                  <div className="flex flex-1 flex-col px-2 pt-4 pb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-brand-navy-deep">{c.course_title}</h3>
                      <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", c.revoked_at ? "bg-destructive/10 text-destructive" : "bg-[#d9f5e8] text-[#0f7a55]")}>{c.revoked_at ? "Revoked" : "Completed"}</span>
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays className="size-3.5 text-brand-blue" aria-hidden="true" />{c.revoked_at ? "Revoked" : `Issued on ${dt.format(new Date(c.issued_at))}`}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><Hash className="size-3.5 text-brand-blue" aria-hidden="true" />{c.serial}</p>
                    {!c.revoked_at ? (
                      <div className="mt-5 flex gap-2">
                        <Link href={`/student/certificates/${c.serial}`} className={cn(buttonVariants(), "flex-1")}><Download aria-hidden="true" /> View &amp; download</Link>
                        <Link href={`/verify/${c.serial}` as never} aria-label={`Public verification page for ${c.course_title}`} title="Public verification page" className={buttonVariants({ variant: "outline", size: "icon" })}><ShieldCheck aria-hidden="true" /></Link>
                      </div>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {inProgress.length ? (
          <section aria-labelledby="progress-title">
            <h2 id="progress-title" className="mb-4 text-lg font-bold text-brand-navy-deep">On the Way</h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {inProgress.map((c) => (
                <li key={c.courseId} className="surface p-5">
                  <div className="flex justify-between gap-3 text-sm"><span className="font-semibold">{c.title}</span><span className="font-semibold text-brand-blue">{c.progress.percent}%</span></div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="bg-brand-gradient h-full rounded-full" style={{ width: `${c.progress.percent}%` }} /></div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
      <PromoBanner title="Keep Learning, Earn More Certificates!" art="/brand/illustrations/trophy.webp" text="Take on your next course to earn more certificates and strengthen your profile." action={<Link href="/courses" className="bg-brand-gradient shine inline-flex h-11 items-center rounded-lg px-6 text-sm font-semibold text-white shadow-card">Explore more courses</Link>} />
    </>
  );
}
