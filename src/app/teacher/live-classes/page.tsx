import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus, Video } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { listTeacherLiveClasses } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";
import { requestNow } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Live classes" };

export default function TeacherLiveClassesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <LiveClasses />
    </Suspense>
  );
}

async function LiveClasses() {
  const access = await requirePortal("teacher", "/teacher/live-classes");
  if (!access.ok) return null;
  const rows = await listTeacherLiveClasses(access.user.id);
  const now = requestNow();
  const upcoming = rows.filter((r) => new Date(r.ends_at).getTime() >= now);
  const past = rows.filter((r) => new Date(r.ends_at).getTime() < now).reverse();
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader title="Live classes" description="Schedule sessions; enrolled students are notified automatically." />
        <Link href="/teacher/live-classes/new" className={buttonVariants({ className: "h-10 px-4" })}>
          <Plus aria-hidden="true" />
          Schedule class
        </Link>
      </div>
      {rows.length === 0 ? (
        <EmptyState icon={Video} title="No live classes yet" description="Schedule a class for one of your courses." />
      ) : (
        <div className="grid gap-6">
          {[
            { label: "Upcoming", items: upcoming },
            { label: "Past", items: past },
          ].map((g) =>
            g.items.length ? (
              <section key={g.label} className="grid gap-2">
                <h2 className="text-sm font-semibold text-muted-foreground">{g.label}</h2>
                <ul className="divide-y rounded-xl border bg-card">
                  {g.items.map((r) => (
                    <li key={r.id}>
                      <Link href={`/teacher/live-classes/${r.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 text-sm hover:bg-muted/50">
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">{r.title}</span>
                          <span className="text-muted-foreground">{r.courses.title}</span>
                        </span>
                        <span className="text-muted-foreground">
                          <LocalTime iso={r.starts_at} />
                        </span>
                        <span className={cn("rounded-full px-2 py-0.5 text-xs capitalize", r.status === "cancelled" ? "bg-destructive/10 text-destructive" : "bg-accent text-brand-navy")}>{r.status}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null,
          )}
        </div>
      )}
    </>
  );
}
