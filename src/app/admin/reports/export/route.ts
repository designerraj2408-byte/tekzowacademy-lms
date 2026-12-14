import { toCsv } from "@/features/admin/csv";
import { parseRange, rangeStart } from "@/features/admin/params";
import { getCourseReport, getTeacherReport } from "@/features/admin/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { canAccessPortal } from "@/lib/permissions/roles";

/** CSV export of the admin reports. Admin-only; the database re-checks. */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.status !== "active" || !canAccessPortal(user.roles, "admin")) {
    return new Response("Forbidden", { status: 403 });
  }
  const url = new URL(request.url);
  const type = url.searchParams.get("type");
  const range = parseRange(url.searchParams.get("range") ?? undefined);
  const from = rangeStart(range, Date.now());
  const stamp = new Date().toISOString().slice(0, 10);

  let csv: string;
  if (type === "courses") {
    const rows = await getCourseReport(from);
    csv = toCsv(rows, [
      { header: "Course", value: (r) => r.title },
      { header: "Status", value: (r) => r.status },
      { header: "Teachers", value: (r) => r.instructors },
      { header: "New enrolments", value: (r) => r.new_enrollments },
      { header: "Active enrolments", value: (r) => r.active_enrollments },
      { header: "Average progress %", value: (r) => r.avg_progress },
      { header: "Completions", value: (r) => r.completions },
      { header: "Quiz attempts", value: (r) => r.quiz_attempts },
      { header: "Average quiz %", value: (r) => r.avg_quiz_percent },
      { header: "Quiz pass rate %", value: (r) => r.quiz_pass_rate },
      { header: "Submissions", value: (r) => r.submissions },
      { header: "Graded", value: (r) => r.graded },
      { header: "Awaiting grading", value: (r) => r.pending_grading },
    ]);
  } else if (type === "teachers") {
    const rows = await getTeacherReport(from);
    csv = toCsv(rows, [
      { header: "Teacher", value: (r) => r.full_name },
      { header: "Account", value: (r) => r.status },
      { header: "Courses", value: (r) => r.courses },
      { header: "Published courses", value: (r) => r.published_courses },
      { header: "Active students", value: (r) => r.active_students },
      { header: "Submissions graded", value: (r) => r.graded },
      { header: "Awaiting grading", value: (r) => r.pending_grading },
      { header: "Live classes", value: (r) => r.live_classes },
    ]);
  } else {
    return new Response("Unknown report", { status: 400 });
  }

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tekzow-${type}-report-${range}-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
