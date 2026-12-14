import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookOpen } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { FilterForm, FilterInput, FilterSelect, TableWrap, td, th } from "@/features/admin/components/admin-parts";
import { parseCourseFilters } from "@/features/admin/params";
import { listCoursesAdmin } from "@/features/admin/queries";
import { CourseStatusBadge } from "@/features/teaching/components/course-status-badge";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Courses" };

export default function AdminCoursesPage(props: PageProps<"/admin/courses">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Courses {...props} />
    </Suspense>
  );
}

async function Courses({ searchParams }: PageProps<"/admin/courses">) {
  const access = await requirePortal("admin", "/admin/courses");
  if (!access.ok) return null;
  const f = parseCourseFilters(await searchParams);
  const courses = await listCoursesAdmin(f);

  return (
    <>
      <PageHeader title="Courses" description="Every course on the platform. Teachers build them; you publish, archive and assign teachers." />
      <FilterForm action="/admin/courses">
        <FilterInput label="Search" name="q" defaultValue={f.q} placeholder="Course title" />
        <FilterSelect
          label="Status"
          name="status"
          defaultValue={f.status ?? ""}
          options={[
            { value: "", label: "Any status" },
            { value: "draft", label: "Draft" },
            { value: "in_review", label: "In review" },
            { value: "published", label: "Published" },
            { value: "archived", label: "Archived" },
          ]}
        />
      </FilterForm>
      {courses.length === 0 ? (
        <EmptyState icon={BookOpen} title="No courses found" description="Teachers create courses from the teacher portal." />
      ) : (
        <TableWrap label="Courses">
          <thead>
            <tr>
              <th className={th}>Course</th>
              <th className={th}>Status</th>
              <th className={th}>Teachers</th>
              <th className={th}>Active students</th>
              <th className={th}>Last updated</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c) => (
              <tr key={c.id} className="hover:bg-muted/30">
                <td className={td}>
                  <Link href={`/admin/courses/${c.id}`} className="font-medium text-brand-blue-deep hover:underline">
                    {c.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">{c.categories?.name}</p>
                </td>
                <td className={td}>
                  <CourseStatusBadge status={c.status} />
                </td>
                <td className={td}>{c.teachers.length ? c.teachers.join(", ") : <span className="text-muted-foreground">None</span>}</td>
                <td className={`${td} tabular-nums`}>{c.activeStudents}</td>
                <td className={td}>
                  <LocalTime iso={c.updated_at} dateOnly />
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}
