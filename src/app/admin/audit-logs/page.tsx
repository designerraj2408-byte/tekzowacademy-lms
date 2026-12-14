import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ScrollText } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { FilterForm, FilterSelect, Pager, TableWrap, td, th } from "@/features/admin/components/admin-parts";
import { AUDIT_ENTITIES, AUDIT_PAGE_SIZE, parseAuditFilters, qs } from "@/features/admin/params";
import { listAuditLogs } from "@/features/admin/queries";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Audit log" };

const ACTION_LABEL: Record<string, string> = {
  "role.granted": "Granted role",
  "role.revoked": "Removed role",
  "user.status_changed": "Changed account status",
  "enrollment.created": "Created enrolment",
  "enrollment.updated": "Changed enrolment",
  "course.created": "Created course",
  "course.status_changed": "Changed course status",
  "course.instructor_added": "Assigned teacher",
  "course.instructor_removed": "Removed teacher",
  "course.pricing_changed": "Changed pricing",
  "category.created": "Created category",
  "category.updated": "Updated category",
  "category.deleted": "Deleted category",
  "announcement.sent": "Sent announcement",
};

function entityHref(type: string, id: string | null): string | null {
  if (!id) return null;
  if (type === "user") return `/admin/users/${id}`;
  if (type === "course") return `/admin/courses/${id}`;
  return null;
}

function details(meta: unknown): string {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return "";
  return Object.entries(meta as Record<string, unknown>)
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ");
}

export default function AuditLogPage(props: PageProps<"/admin/audit-logs">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <AuditLog {...props} />
    </Suspense>
  );
}

async function AuditLog({ searchParams }: PageProps<"/admin/audit-logs">) {
  const access = await requirePortal("admin", "/admin/audit-logs");
  if (!access.ok) return null;
  const f = parseAuditFilters(await searchParams);
  const { rows, total } = await listAuditLogs(f);
  const pageCount = Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE));

  return (
    <>
      <PageHeader title="Audit log" description="Privileged changes made in the app, newest first. Entries can't be edited or deleted." />
      <FilterForm action="/admin/audit-logs">
        <FilterSelect
          label="About"
          name="entity"
          defaultValue={f.entity ?? ""}
          options={[{ value: "", label: "Everything" }, ...AUDIT_ENTITIES.map((e) => ({ value: e, label: e[0].toUpperCase() + e.slice(1) + "s" }))]}
        />
      </FilterForm>
      {rows.length === 0 ? (
        <EmptyState icon={ScrollText} title="No entries yet" description="Role, account, enrolment, course and category changes are recorded here." />
      ) : (
        <TableWrap label="Audit log">
          <thead>
            <tr>
              <th className={th}>When</th>
              <th className={th}>Who</th>
              <th className={th}>Action</th>
              <th className={th}>Details</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const href = entityHref(r.entity_type, r.entity_id);
              return (
                <tr key={r.id}>
                  <td className={`${td} whitespace-nowrap`}>
                    <LocalTime iso={r.created_at} />
                  </td>
                  <td className={td}>{r.actor?.full_name || <span className="text-muted-foreground">System</span>}</td>
                  <td className={td}>
                    {href ? (
                      <Link href={href} className="font-medium text-brand-blue-deep hover:underline">
                        {ACTION_LABEL[r.action] ?? r.action}
                      </Link>
                    ) : (
                      <span className="font-medium">{ACTION_LABEL[r.action] ?? r.action}</span>
                    )}
                  </td>
                  <td className={`${td} max-w-md text-xs break-words text-muted-foreground`}>{details(r.metadata_json)}</td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      )}
      <Pager page={Math.min(f.page, pageCount)} pageCount={pageCount} href={(p) => `/admin/audit-logs${qs({ entity: f.entity, page: p })}`} />
    </>
  );
}
