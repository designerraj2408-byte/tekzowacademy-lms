import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { buttonVariants } from "@/components/ui/button";
import { PageLoading } from "@/components/states/states";
import { Pill, RangeNav, TableWrap, td, th } from "@/features/admin/components/admin-parts";
import { parseRange, rangeStart, type RangeKey } from "@/features/admin/params";
import { getCourseReport, getTeacherReport } from "@/features/admin/queries";
import { CourseStatusBadge } from "@/features/teaching/components/course-status-badge";
import { requirePortal } from "@/lib/auth/session";
import { requestNow } from "@/lib/time";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage(props: PageProps<"/admin/reports">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Reports {...props} />
    </Suspense>
  );
}

function ExportLink({ type, range }: { type: "courses" | "teachers"; range: RangeKey }) {
  return (
    <a href={`/admin/reports/export?type=${type}&range=${range}`} className={buttonVariants({ variant: "outline" })} download>
      <Download aria-hidden="true" /> Export CSV
    </a>
  );
}

async function Reports({ searchParams }: PageProps<"/admin/reports">) {
  const access = await requirePortal("admin", "/admin/reports");
  if (!access.ok) return null;
  const range = parseRange((await searchParams).range);
  const from = rangeStart(range, requestNow());
  const [courses, teachers] = await Promise.all([getCourseReport(from), getTeacherReport(from)]);

  return (
    <>
      <PageHeader
        title="Reports"
        description="Learning activity from real platform data. Counts marked “in range” use the selected period; the rest are current totals. Revenue and orders arrive with payments."
      />
      <RangeNav range={range} base="/admin/reports" />

      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Courses</h2>
          <ExportLink type="courses" range={range} />
        </div>
        {courses.length === 0 ? (
          <p className="text-sm text-muted-foreground">No courses yet.</p>
        ) : (
          <TableWrap label="Course report">
            <thead>
              <tr>
                <th className={th}>Course</th>
                <th className={th}>New enrolments (in range)</th>
                <th className={th}>Active students</th>
                <th className={th}>Avg progress</th>
                <th className={th}>Completed</th>
                <th className={th}>Quiz attempts (in range)</th>
                <th className={th}>Avg quiz / pass rate</th>
                <th className={th}>Submissions (in range)</th>
                <th className={th}>To grade</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {courses.map((c) => (
                <tr key={c.course_id}>
                  <td className={td}>
                    <Link href={`/admin/courses/${c.course_id}`} className="font-medium text-brand-blue-deep hover:underline">
                      {c.title}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <CourseStatusBadge status={c.status} />
                      {c.instructors ? <span className="text-xs text-muted-foreground">{c.instructors}</span> : null}
                    </div>
                  </td>
                  <td className={td}>{c.new_enrollments}</td>
                  <td className={td}>{c.active_enrollments}</td>
                  <td className={td}>{c.active_enrollments ? `${c.avg_progress}%` : "—"}</td>
                  <td className={td}>{c.completions}</td>
                  <td className={td}>{c.quiz_attempts}</td>
                  <td className={td}>{c.quiz_attempts ? `${c.avg_quiz_percent}% / ${c.quiz_pass_rate}%` : "—"}</td>
                  <td className={td}>{c.submissions}</td>
                  <td className={td}>{c.pending_grading ? <Pill tone="warning">{c.pending_grading}</Pill> : 0}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </section>

      <section className="mt-8 grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Teachers</h2>
          <ExportLink type="teachers" range={range} />
        </div>
        {teachers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No teachers yet. Grant the Teacher role on the Users page.</p>
        ) : (
          <TableWrap label="Teacher report">
            <thead>
              <tr>
                <th className={th}>Teacher</th>
                <th className={th}>Courses (published)</th>
                <th className={th}>Active students</th>
                <th className={th}>Graded (in range)</th>
                <th className={th}>Waiting to grade</th>
                <th className={th}>Live classes (in range)</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {teachers.map((t) => (
                <tr key={t.teacher_id}>
                  <td className={td}>
                    <Link href={`/admin/users/${t.teacher_id}`} className="font-medium text-brand-blue-deep hover:underline">
                      {t.full_name || "Unnamed"}
                    </Link>
                    {t.status !== "active" ? (
                      <span className="ml-2">
                        <Pill tone="destructive">Deactivated</Pill>
                      </span>
                    ) : null}
                  </td>
                  <td className={td}>
                    {t.courses} ({t.published_courses})
                  </td>
                  <td className={td}>{t.active_students}</td>
                  <td className={td}>{t.graded}</td>
                  <td className={td}>{t.pending_grading ? <Pill tone="warning">{t.pending_grading}</Pill> : 0}</td>
                  <td className={td}>{t.live_classes}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </section>
    </>
  );
}
