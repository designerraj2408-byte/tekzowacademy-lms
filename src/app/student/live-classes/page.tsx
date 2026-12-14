import type { Metadata } from "next";
import { Suspense } from "react";
import { ExternalLink, Video } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { listStudentLiveClasses } from "@/features/teaching/queries";
import { requirePortal } from "@/lib/auth/session";
import { requestNow } from "@/lib/time";

export const metadata: Metadata = { title: "Live classes" };

const JOIN_WINDOW_MS = 15 * 60_000;

export default function StudentLiveClassesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <LiveClasses />
    </Suspense>
  );
}

async function LiveClasses() {
  const access = await requirePortal("student", "/student/live-classes");
  if (!access.ok) return null;
  const rows = await listStudentLiveClasses();
  const now = requestNow();
  const upcoming = rows.filter((r) => new Date(r.ends_at).getTime() >= now);
  const past = rows.filter((r) => new Date(r.ends_at).getTime() < now).reverse().slice(0, 20);
  return (
    <>
      <PageHeader title="Live classes" description="Sessions for the courses you're enrolled in. Times are shown in your device's time zone." />
      {rows.length === 0 ? (
        <EmptyState icon={Video} title="No live classes scheduled" description="When your teachers schedule a class, it will appear here." />
      ) : (
        <div className="grid gap-6">
          <section className="grid gap-2">
            <h2 className="text-sm font-semibold text-muted-foreground">Upcoming</h2>
            {upcoming.length === 0 ? <p className="text-sm text-muted-foreground">Nothing scheduled right now.</p> : null}
            <ul className="grid gap-3">
              {upcoming.map((r) => {
                const start = new Date(r.starts_at).getTime();
                const joinable = r.status === "scheduled" && now >= start - JOIN_WINDOW_MS;
                return (
                  <li key={r.id} className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{r.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {r.courses.title} · <LocalTime iso={r.starts_at} />
                      </p>
                      {r.description ? <p className="mt-1 line-clamp-2 text-sm">{r.description}</p> : null}
                    </div>
                    {r.status === "cancelled" ? (
                      <span className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs text-destructive">Cancelled</span>
                    ) : joinable ? (
                      <a
                        href={r.meeting_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-navy px-4 text-sm font-medium text-white hover:bg-brand-navy/90"
                      >
                        Join class
                        <ExternalLink className="size-4" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">Join link opens 15 min before</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
          {past.length ? (
            <section className="grid gap-2">
              <h2 className="text-sm font-semibold text-muted-foreground">Past</h2>
              <ul className="divide-y rounded-xl border bg-card text-sm">
                {past.map((r) => (
                  <li key={r.id} className="flex flex-wrap gap-x-4 p-3">
                    <span className="flex-1">{r.title}</span>
                    <span className="text-muted-foreground">
                      <LocalTime iso={r.starts_at} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </>
  );
}
