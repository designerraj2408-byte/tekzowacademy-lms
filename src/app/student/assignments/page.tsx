import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClipboardList } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { StatusBadge } from "@/features/assessments/components/status-badge";
import { listMyAssignments } from "@/features/assessments/queries";
import { requirePortal } from "@/lib/auth/session";
import { requestNow } from "@/lib/time";

export const metadata: Metadata = { title: "Assignments" };

export default function AssignmentsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Assignments />
    </Suspense>
  );
}

async function Assignments() {
  const access = await requirePortal("student", "/student/assignments");
  if (!access.ok) return null;
  const items = await listMyAssignments(access.user.id);
  const now = requestNow();

  return (
    <>
      <PageHeader title="Assignments" description="Work to submit for your enrolled courses." />
      {items.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No assignments yet" description="Assignments from your courses will appear here." />
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {items.map((a) => {
            const overdue = !a.submission && a.dueAt && new Date(a.dueAt).getTime() < now;
            return (
              <li key={a.id}>
                <Link
                  href={`/student/assignments/${a.id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{a.title}</span>
                    <span className="block text-sm text-muted-foreground">{a.courseTitle}</span>
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {a.dueAt ? (
                      <>
                        Due <LocalTime iso={a.dueAt} />
                      </>
                    ) : (
                      "No due date"
                    )}
                  </span>
                  {a.submission?.status === "graded" ? (
                    <StatusBadge tone="graded">
                      Graded {Number(a.submission.score)}/{a.maxScore}
                    </StatusBadge>
                  ) : a.submission ? (
                    <StatusBadge tone={a.submission.is_late ? "late" : "submitted"}>
                      {a.submission.is_late ? "Submitted late" : "Submitted"}
                    </StatusBadge>
                  ) : overdue ? (
                    <StatusBadge tone="overdue">{a.allowLate ? "Overdue" : "Closed"}</StatusBadge>
                  ) : (
                    <StatusBadge tone="todo">To do</StatusBadge>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
