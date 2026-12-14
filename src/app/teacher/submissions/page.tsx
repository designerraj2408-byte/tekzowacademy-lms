import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClipboardCheck } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { StatusBadge } from "@/features/assessments/components/status-badge";
import { listSubmissionsForGrading } from "@/features/assessments/queries";
import { requirePortal } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Submissions" };

const FILTERS = [
  { id: "pending", label: "To grade" },
  { id: "graded", label: "Graded" },
  { id: "all", label: "All" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];

export default function SubmissionsPage(props: PageProps<"/teacher/submissions">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Submissions {...props} />
    </Suspense>
  );
}

async function Submissions({ searchParams }: PageProps<"/teacher/submissions">) {
  const access = await requirePortal("teacher", "/teacher/submissions");
  if (!access.ok) return null;
  const sp = await searchParams;
  const filter: Filter = FILTERS.some((f) => f.id === sp.status) ? (sp.status as Filter) : "pending";
  const rows = await listSubmissionsForGrading(filter);

  return (
    <>
      <PageHeader title="Submissions" description="Assignment work from students in your courses." />
      <nav aria-label="Filter submissions" className="mb-4 flex gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.id}
            href={f.id === "pending" ? "/teacher/submissions" : `/teacher/submissions?status=${f.id}`}
            aria-current={filter === f.id ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1 text-sm",
              filter === f.id ? "border-brand-navy bg-brand-navy text-white" : "bg-card hover:bg-muted",
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={filter === "pending" ? "Nothing to grade" : "No submissions"}
          description={filter === "pending" ? "New submissions from your students will appear here." : "Submissions will appear here."}
        />
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {rows.map((s) => (
            <li key={s.id}>
              <Link
                href={`/teacher/submissions/${s.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{s.studentName}</span>
                  <span className="block text-sm text-muted-foreground">
                    {s.assignmentTitle} · {s.courseTitle}
                  </span>
                </span>
                <span className="text-sm text-muted-foreground">
                  <LocalTime iso={s.submittedAt} />
                </span>
                {s.status === "graded" ? (
                  <StatusBadge tone="graded">
                    {Number(s.score)}/{s.maxScore}
                  </StatusBadge>
                ) : (
                  <StatusBadge tone={s.isLate ? "late" : "submitted"}>{s.isLate ? "Late" : "To grade"}</StatusBadge>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
