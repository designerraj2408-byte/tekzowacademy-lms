import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2, ClipboardCheck, ClipboardList, Clock, Headset, TriangleAlert } from "lucide-react";
import { FilterPills, PageBanner, Panel, StatCard } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/features/assessments/components/status-badge";
import { listMyAssignments } from "@/features/assessments/queries";
import { requirePortal } from "@/lib/auth/session";
import { requestNow } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Assignments" };

type Item = Awaited<ReturnType<typeof listMyAssignments>>[number];
type State = "pending" | "submitted" | "reviewed" | "overdue";
const FILTERS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "submitted", label: "Submitted" },
  { id: "reviewed", label: "Reviewed" },
  { id: "overdue", label: "Overdue" },
] as const;

export default function AssignmentsPage({ searchParams }: PageProps<"/student/assignments">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Assignments searchParams={searchParams} />
    </Suspense>
  );
}

function stateOf(a: Item, now: number): State {
  if (a.submission) return a.submission.status === "graded" ? "reviewed" : "submitted";
  return a.dueAt && new Date(a.dueAt).getTime() < now ? "overdue" : "pending";
}

function Badge({ a, state }: { a: Item; state: State }) {
  if (state === "reviewed") return <StatusBadge tone="graded">Graded {Number(a.submission!.score)}/{a.maxScore}</StatusBadge>;
  if (state === "submitted") return <StatusBadge tone={a.submission!.is_late ? "late" : "submitted"}>{a.submission!.is_late ? "Submitted late" : "Submitted"}</StatusBadge>;
  if (state === "overdue") return <StatusBadge tone="overdue">{a.allowLate ? "Overdue" : "Closed"}</StatusBadge>;
  return <StatusBadge tone="todo">Pending</StatusBadge>;
}

async function Assignments({ searchParams }: { searchParams: PageProps<"/student/assignments">["searchParams"] }) {
  const access = await requirePortal("student", "/student/assignments");
  if (!access.ok) return null;
  const { show } = await searchParams;
  const now = requestNow();
  const items = (await listMyAssignments(access.user.id)).map((a) => ({ a, state: stateOf(a, now) }));
  const count = (s: State) => items.filter((i) => i.state === s).length;
  const filter = FILTERS.find((f) => f.id === show)?.id ?? "all";
  const shown = filter === "all" ? items : items.filter((i) => i.state === filter);
  const handedIn = count("submitted") + count("reviewed");
  const percent = items.length ? Math.round((handedIn / items.length) * 100) : 0;
  const deadlines = items.filter((i) => i.state === "pending" && i.a.dueAt).slice(0, 4);

  return (
    <>
      <PageBanner
        crumb="Assignments"
        title="Your"
        accent="Assignments"
        description="Submit your work, track deadlines and get feedback from your instructors."
        art="/brand/art/clipboard.webp"
        artKind="object"
        stats={
          <>
            <StatCard label="Total assignments" value={items.length} icon={ClipboardList} tone="blue" />
            <StatCard label="Pending" value={count("pending")} icon={Clock} tone="amber" />
            <StatCard label="Submitted" value={handedIn} icon={CheckCircle2} tone="green" />
            <StatCard label="Overdue" value={count("overdue")} icon={TriangleAlert} tone="rose" />
          </>
        }
      />
      {items.length === 0 ? (
        <EmptyState art="generic" icon={ClipboardList} title="No assignments yet" description="Assignments from your courses will appear here." />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0">
            <FilterPills
              label="Filter assignments"
              items={FILTERS.map((f) => ({ label: f.label, href: f.id === "all" ? "/student/assignments" : `/student/assignments?show=${f.id}`, active: filter === f.id, count: f.id === "all" ? items.length : count(f.id) }))}
            />
            {shown.length ? (
              <ul className="surface mt-5 divide-y overflow-hidden">
                {shown.map(({ a, state }) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:flex-nowrap sm:p-5">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-brand-blue"><ClipboardCheck className="size-5" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1 basis-40">
                      <Link href={`/student/assignments/${a.id}`} className="block font-semibold text-brand-navy-deep hover:text-brand-blue">{a.title}</Link>
                      <span className="block text-sm text-muted-foreground">{a.courseTitle}</span>
                    </span>
                    <span className="w-full text-xs text-muted-foreground sm:w-36">{a.dueAt ? <>Due <LocalTime iso={a.dueAt} /></> : "No due date"}</span>
                    <span className="sm:w-32"><Badge a={a} state={state} /></span>
                    <Link href={`/student/assignments/${a.id}`} aria-label={`Open ${a.title}`} className={cn(buttonVariants({ variant: state === "pending" || (state === "overdue" && a.allowLate) ? "default" : "outline", size: "sm" }), "ml-auto w-20")}>
                      {state === "pending" || (state === "overdue" && a.allowLate) ? "Submit" : state === "reviewed" ? "Review" : "View"}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState className="mt-5" icon={ClipboardList} title="Nothing here" description="No assignments match this filter." />
            )}
          </div>
          <aside className="grid content-start gap-5">
            <Panel title="Your Progress">
              <p className="flex items-baseline justify-between"><span className="text-3xl font-bold text-brand-blue">{percent}%</span><span className="text-sm text-muted-foreground">{handedIn} of {items.length} submitted</span></p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="bg-brand-gradient animate-grow h-full rounded-full" style={{ width: `${percent}%` }} /></div>
            </Panel>
            <Panel title="Upcoming Deadlines">
              {deadlines.length ? (
                <ul className="grid gap-3.5">
                  {deadlines.map(({ a }) => (
                    <li key={a.id} className="flex items-start gap-3">
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-brand-navy-deep">{a.title}</p>
                        <p className="text-xs text-muted-foreground"><LocalTime iso={a.dueAt!} /></p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No upcoming deadlines.</p>
              )}
            </Panel>
            <section className="bg-brand-gradient rounded-2xl p-5 text-white">
              <Headset className="size-8" strokeWidth={1.75} aria-hidden="true" />
              <p className="mt-3 font-bold">Need Help?</p>
              <p className="mt-1 text-sm text-white/85">Stuck on an assignment? Our support team can help.</p>
              <Link href="/student/support" className="mt-4 inline-flex h-9 items-center rounded-lg bg-white px-4 text-sm font-semibold text-brand-blue-deep hover:bg-white/90">Contact support</Link>
            </section>
          </aside>
        </div>
      )}
    </>
  );
}
