import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/dashboard-parts";
import { PageLoading } from "@/components/states/states";
import { LocalTime } from "@/components/states/local-time";
import { setEnrollmentStatusAction, setRoleAction, setUserStatusAction } from "@/features/admin/actions";
import { Pill, TableWrap, td, th } from "@/features/admin/components/admin-parts";
import { GrantEnrollmentForm } from "@/features/admin/components/grant-enrollment-form";
import { InlineAction } from "@/features/admin/components/inline-action";
import { getUserDetail } from "@/features/admin/queries";
import { Card } from "@/features/teaching/components/form-kit";
import { requirePortal } from "@/lib/auth/session";
import { APP_ROLES, ROLE_LABEL } from "@/lib/permissions/roles";

export const metadata: Metadata = { title: "User" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ENROLLMENT_TONE = { active: "success", expired: "muted", revoked: "destructive", refunded: "warning" } as const;

export default function UserPage({ params }: PageProps<"/admin/users/[userId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <UserDetail params={params} />
    </Suspense>
  );
}

async function UserDetail({ params }: { params: PageProps<"/admin/users/[userId]">["params"] }) {
  const { userId } = await params;
  const access = await requirePortal("admin", `/admin/users/${userId}`);
  if (!access.ok) return null;
  if (!UUID.test(userId)) notFound();
  const detail = await getUserDetail(userId);
  if (!detail) notFound();
  const { profile, enrollments, courses } = detail;
  const me = access.user;
  const isSelf = me.id === profile.id;
  const canManageAdmins = me.roles.includes("super_admin");
  const isAdminTarget = profile.roles.some((r) => r === "admin" || r === "super_admin");

  return (
    <>
      <Link href="/admin/users" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-brand-blue-deep hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" /> All users
      </Link>
      <PageHeader title={profile.full_name || "Unnamed user"} description={profile.email} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Account">
          <dl className="grid grid-cols-[140px_1fr] gap-y-2 text-sm">
            <dt className="text-muted-foreground">Status</dt>
            <dd>
              <Pill tone={profile.status === "active" ? "success" : "destructive"}>{profile.status === "active" ? "Active" : "Deactivated"}</Pill>
            </dd>
            <dt className="text-muted-foreground">Phone</dt>
            <dd>{profile.phone || "—"}</dd>
            <dt className="text-muted-foreground">Time zone</dt>
            <dd>{profile.timezone}</dd>
            <dt className="text-muted-foreground">Joined</dt>
            <dd>
              <LocalTime iso={profile.created_at} />
            </dd>
            <dt className="text-muted-foreground">Last sign-in</dt>
            <dd>{profile.last_sign_in_at ? <LocalTime iso={profile.last_sign_in_at} /> : "Never"}</dd>
          </dl>
          {isSelf ? (
            <p className="text-xs text-muted-foreground">This is your account. You can&apos;t deactivate it or remove your own admin access.</p>
          ) : isAdminTarget && !canManageAdmins ? (
            <p className="text-xs text-muted-foreground">Only a super admin can change an admin&apos;s account.</p>
          ) : profile.status === "active" ? (
            <InlineAction
              action={setUserStatusAction}
              fields={{ userId: profile.id, status: "deactivated" }}
              label="Deactivate account"
              variant="destructive"
              confirm="Deactivate this account? The user loses access to every portal until reactivated."
            />
          ) : (
            <InlineAction action={setUserStatusAction} fields={{ userId: profile.id, status: "active" }} label="Reactivate account" variant="default" />
          )}
        </Card>

        <Card title="Roles" description="Students can learn, teachers build courses, admins run the platform.">
          <ul className="grid gap-2">
            {APP_ROLES.map((role) => {
              const has = profile.roles.includes(role);
              const adminRole = role === "admin" || role === "super_admin";
              const locked = (adminRole && !canManageAdmins) || (isSelf && adminRole && has);
              return (
                <li key={role} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                  <span className="text-sm font-medium">
                    {ROLE_LABEL[role]} {has ? <Pill tone="success">Granted</Pill> : null}
                  </span>
                  {locked ? (
                    <span className="text-xs text-muted-foreground">{isSelf && has ? "Your own access" : "Super admin only"}</span>
                  ) : has ? (
                    <InlineAction
                      action={setRoleAction}
                      fields={{ userId: profile.id, role, grant: "0" }}
                      label="Remove"
                      variant="ghost"
                      confirm={`Remove the ${ROLE_LABEL[role]} role from this user?`}
                    />
                  ) : (
                    <InlineAction action={setRoleAction} fields={{ userId: profile.id, role, grant: "1" }} label="Grant" />
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <div className="mt-4 grid gap-4">
        <Card title="Course access" description="Manual grants are for scholarships, staff or corrections. Paid enrolments arrive with payments.">
          {enrollments.length === 0 ? (
            <p className="text-sm text-muted-foreground">Not enrolled in any course.</p>
          ) : (
            <TableWrap label="Enrolments">
              <thead>
                <tr>
                  <th className={th}>Course</th>
                  <th className={th}>Status</th>
                  <th className={th}>Source</th>
                  <th className={th}>Enrolled</th>
                  <th className={th}>Expires</th>
                  <th className={th}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {enrollments.map((e) => (
                  <tr key={e.id}>
                    <td className={td}>
                      {e.courses ? (
                        <Link href={`/admin/courses/${e.courses.id}`} className="font-medium text-brand-blue-deep hover:underline">
                          {e.courses.title}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={td}>
                      <Pill tone={ENROLLMENT_TONE[e.status]}>{e.status}</Pill>
                    </td>
                    <td className={td}>{e.source}</td>
                    <td className={td}>
                      <LocalTime iso={e.enrolled_at} dateOnly />
                    </td>
                    <td className={td}>{e.expires_at ? <LocalTime iso={e.expires_at} dateOnly /> : "Lifetime"}</td>
                    <td className={td}>
                      {e.status === "active" ? (
                        <InlineAction
                          action={setEnrollmentStatusAction}
                          fields={{ enrollmentId: e.id, userId: profile.id, status: "revoked" }}
                          label="Revoke"
                          variant="destructive"
                          confirm="Revoke access to this course? Progress is kept and access can be restored."
                        />
                      ) : e.status === "revoked" ? (
                        <InlineAction action={setEnrollmentStatusAction} fields={{ enrollmentId: e.id, userId: profile.id, status: "active" }} label="Restore" />
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
          {profile.status === "active" ? (
            <div className="border-t pt-4">
              <h3 className="mb-3 text-sm font-semibold">Grant access to a course</h3>
              <GrantEnrollmentForm userId={profile.id} courses={courses} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Reactivate the account to grant course access.</p>
          )}
        </Card>
      </div>
    </>
  );
}
