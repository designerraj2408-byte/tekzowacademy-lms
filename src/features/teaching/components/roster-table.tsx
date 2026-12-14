import { LocalTime } from "@/components/states/local-time";

type Row = {
  student_id: string;
  full_name: string;
  enrollment_status: string;
  enrolled_at: string;
  expires_at: string | null;
  completed_lessons: number;
  total_lessons: number;
  progress_percent: number;
  last_activity: string | null;
};

export function RosterTable({ rows }: { rows: Row[] }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">No students enrolled yet.</p>;
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-sm">
        <caption className="sr-only">Enrolled students and their progress</caption>
        <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-medium">Student</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Progress</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Enrolled</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Last activity</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((r) => (
            <tr key={r.student_id}>
              <td className="px-4 py-3 font-medium">{r.full_name || "Student"}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-24 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={r.progress_percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${r.full_name} progress`}>
                    <div className="h-full bg-brand-cyan" style={{ width: `${r.progress_percent}%` }} />
                  </div>
                  <span className="tabular-nums">{r.progress_percent}%</span>
                  <span className="text-xs text-muted-foreground">
                    ({r.completed_lessons}/{r.total_lessons})
                  </span>
                </div>
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                <LocalTime iso={r.enrolled_at} dateOnly />
              </td>
              <td className="px-4 py-3 text-muted-foreground">{r.last_activity ? <LocalTime iso={r.last_activity} /> : "—"}</td>
              <td className="px-4 py-3 capitalize">{r.enrollment_status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
