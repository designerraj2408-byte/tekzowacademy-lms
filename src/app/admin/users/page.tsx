import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { EmptyState, PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { FilterForm, FilterInput, FilterSelect, Pager, Pill, TableWrap, td, th } from "@/features/admin/components/admin-parts";
import { USERS_PAGE_SIZE, parseUserFilters, qs } from "@/features/admin/params";
import { listUsers } from "@/features/admin/queries";
import { requirePortal } from "@/lib/auth/session";
import { APP_ROLES, ROLE_LABEL } from "@/lib/permissions/roles";

export const metadata: Metadata = { title: "Users" };

export default function UsersPage(props: PageProps<"/admin/users">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <UsersList {...props} />
    </Suspense>
  );
}

async function UsersList({ searchParams }: PageProps<"/admin/users">) {
  const access = await requirePortal("admin", "/admin/users");
  if (!access.ok) return null;
  const f = parseUserFilters(await searchParams);
  const { rows, total } = await listUsers(f);
  const pageCount = Math.max(1, Math.ceil(total / USERS_PAGE_SIZE));

  return (
    <>
      <PageHeader title="Users" description={`${total} ${total === 1 ? "account" : "accounts"} match. Open one to change roles, status or course access.`} />
      <FilterForm action="/admin/users">
        <FilterInput label="Search" name="q" defaultValue={f.q} placeholder="Name or email" />
        <FilterSelect
          label="Role"
          name="role"
          defaultValue={f.role ?? ""}
          options={[{ value: "", label: "Any role" }, ...APP_ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))]}
        />
        <FilterSelect
          label="Status"
          name="status"
          defaultValue={f.status ?? ""}
          options={[
            { value: "", label: "Any status" },
            { value: "active", label: "Active" },
            { value: "deactivated", label: "Deactivated" },
          ]}
        />
      </FilterForm>
      {rows.length === 0 ? (
        <EmptyState icon={Users} title="No users found" description="Try a different search or filter." />
      ) : (
        <TableWrap label="Users">
          <thead>
            <tr>
              <th className={th}>Name</th>
              <th className={th}>Roles</th>
              <th className={th}>Status</th>
              <th className={th}>Joined</th>
              <th className={th}>Last sign-in</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="hover:bg-muted/30">
                <td className={td}>
                  <Link href={`/admin/users/${u.id}`} className="font-medium text-brand-blue-deep hover:underline">
                    {u.full_name || "Unnamed user"}
                  </Link>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </td>
                <td className={td}>
                  <div className="flex flex-wrap gap-1">
                    {u.roles.map((r) => (
                      <Pill key={r} tone={r === "student" ? "muted" : "info"}>
                        {ROLE_LABEL[r]}
                      </Pill>
                    ))}
                  </div>
                </td>
                <td className={td}>
                  <Pill tone={u.status === "active" ? "success" : "destructive"}>{u.status === "active" ? "Active" : "Deactivated"}</Pill>
                </td>
                <td className={td}>
                  <LocalTime iso={u.created_at} dateOnly />
                </td>
                <td className={td}>{u.last_sign_in_at ? <LocalTime iso={u.last_sign_in_at} /> : <span className="text-muted-foreground">Never</span>}</td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
      <Pager page={Math.min(f.page, pageCount)} pageCount={pageCount} href={(p) => `/admin/users${qs({ q: f.q, role: f.role, status: f.status, page: p })}`} />
    </>
  );
}
