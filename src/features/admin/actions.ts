"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { COURSE_TAGS } from "@/features/courses/queries";
import type { ActionState } from "@/features/teaching/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { APP_ROLES, canAccessPortal } from "@/lib/permissions/roles";
import { createClient } from "@/lib/supabase/server";

/*
 * Authorization: each action checks for an active admin here, and the
 * database functions/RLS check again (is_admin(), super-admin rules,
 * self-protection). Input is validated with Zod before any database call.
 */

const uuid = z.uuid();
const GENERIC = "Something went wrong. Please try again.";

async function admin() {
  const user = await getCurrentUser();
  if (!user || user.status !== "active" || !canAccessPortal(user.roles, "admin")) return null;
  return user;
}

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
}

function fail(error: z.ZodError | string): ActionState {
  if (typeof error === "string") return { status: "error", message: error };
  return {
    status: "error",
    message: "Please fix the highlighted fields.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[]>,
  };
}

function ok(message: string): ActionState {
  return { status: "success", message };
}

function dbError(error: { code?: string; message: string }): string {
  if (error.code === "P0001" || error.code === "22023") return error.message;
  if (error.code === "42501") return error.message.startsWith("Only") ? `${error.message}.` : "You don't have permission to do that.";
  if (error.code === "P0002") return "Not found. It may have been removed.";
  if (error.code === "23503" || error.code === "23001") return "This is in use (for example by courses) and can't be deleted.";
  if (error.code === "23505") return "That already exists.";
  return GENERIC;
}

const NOT_ADMIN = fail("Only active admins can do this.");

// ---------------------------------------------------------------- users

export async function setRoleAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = z
    .object({ userId: uuid, role: z.enum(APP_ROLES), grant: z.enum(["1", "0"]) })
    .safeParse({ userId: str(fd, "userId"), role: str(fd, "role"), grant: str(fd, "grant") });
  if (!p.success) return fail("Invalid request.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_role", {
    _user_id: p.data.userId,
    _role: p.data.role,
    _grant: p.data.grant === "1",
  });
  if (error) return fail(dbError(error));
  revalidatePath(`/admin/users/${p.data.userId}`);
  revalidatePath("/admin/users");
  return ok(p.data.grant === "1" ? "Role granted." : "Role removed.");
}

export async function setUserStatusAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = z
    .object({ userId: uuid, status: z.enum(["active", "deactivated"]) })
    .safeParse({ userId: str(fd, "userId"), status: str(fd, "status") });
  if (!p.success) return fail("Invalid request.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_user_status", { _user_id: p.data.userId, _status: p.data.status });
  if (error) return fail(dbError(error));
  revalidatePath(`/admin/users/${p.data.userId}`);
  revalidatePath("/admin/users");
  return ok(p.data.status === "active" ? "Account reactivated." : "Account deactivated.");
}

// ---------------------------------------------------------------- enrolments

const grantSchema = z.object({
  userId: uuid,
  courseId: z.uuid({ error: "Choose a course." }),
  validityDays: z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 3650), "Enter 1–3650 days, or leave empty for lifetime access."),
});

export async function grantEnrollmentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = grantSchema.safeParse({ userId: str(fd, "userId"), courseId: str(fd, "courseId"), validityDays: str(fd, "validityDays") });
  if (!p.success) return fail(p.error);
  const expiresAt = p.data.validityDays ? new Date(Date.now() + Number(p.data.validityDays) * 86_400_000).toISOString() : null;
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_grant_enrollment", {
    _student_id: p.data.userId,
    _course_id: p.data.courseId,
    _expires_at: expiresAt,
  });
  if (error) return fail(dbError(error));
  revalidatePath(`/admin/users/${p.data.userId}`);
  return ok("Enrolment granted. The student has been notified.");
}

export async function setEnrollmentStatusAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = z
    .object({ enrollmentId: uuid, userId: uuid, status: z.enum(["active", "revoked"]) })
    .safeParse({ enrollmentId: str(fd, "enrollmentId"), userId: str(fd, "userId"), status: str(fd, "status") });
  if (!p.success) return fail("Invalid request.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_enrollment_status", { _enrollment_id: p.data.enrollmentId, _status: p.data.status });
  if (error) return fail(dbError(error));
  revalidatePath(`/admin/users/${p.data.userId}`);
  return ok(p.data.status === "active" ? "Access restored." : "Access revoked.");
}

// ---------------------------------------------------------------- courses

async function refreshCourse(courseId: string) {
  revalidatePath(`/admin/courses/${courseId}`);
  revalidatePath("/admin/courses");
  revalidatePath("/admin/reviews");
  updateTag(COURSE_TAGS.catalog);
  const supabase = await createClient();
  const { data } = await supabase.from("courses").select("slug").eq("id", courseId).maybeSingle();
  if (data) updateTag(COURSE_TAGS.course(data.slug));
}

export async function setCourseStatusAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = z
    .object({ courseId: uuid, status: z.enum(["draft", "published", "archived"]) })
    .safeParse({ courseId: str(fd, "courseId"), status: str(fd, "status") });
  if (!p.success) return fail("Invalid request.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_course_status", { _course_id: p.data.courseId, _status: p.data.status });
  if (error) return fail(dbError(error));
  await refreshCourse(p.data.courseId);
  return ok({ draft: "Moved back to draft.", published: "Course published.", archived: "Course archived." }[p.data.status]);
}

export async function setCourseInstructorAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = z
    .object({ courseId: uuid, userId: z.uuid({ error: "Choose a teacher." }), add: z.enum(["1", "0"]) })
    .safeParse({ courseId: str(fd, "courseId"), userId: str(fd, "userId"), add: str(fd, "add") });
  if (!p.success) return fail(p.error);
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_course_instructor", {
    _course_id: p.data.courseId,
    _user_id: p.data.userId,
    _add: p.data.add === "1",
  });
  if (error) return fail(dbError(error));
  await refreshCourse(p.data.courseId);
  return ok(p.data.add === "1" ? "Teacher assigned." : "Teacher removed.");
}

// ---------------------------------------------------------------- categories

const categorySchema = z.object({
  name: z.string().trim().min(2, "At least 2 characters.").max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens."),
  description: z.string().trim().max(1000),
  sortOrder: z.coerce.number().int().min(-1000).max(1000),
  isActive: z.boolean(),
});

function categoryInput(fd: FormData) {
  return categorySchema.safeParse({
    name: str(fd, "name"),
    slug: str(fd, "slug"),
    description: str(fd, "description"),
    sortOrder: str(fd, "sortOrder") || "0",
    isActive: fd.get("isActive") === "on",
  });
}

function refreshCategories() {
  revalidatePath("/admin/categories");
  updateTag(COURSE_TAGS.categories);
  updateTag(COURSE_TAGS.catalog);
}

export async function createCategoryAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = categoryInput(fd);
  if (!p.success) return fail(p.error);
  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert({
    name: p.data.name,
    slug: p.data.slug,
    description: p.data.description || null,
    sort_order: p.data.sortOrder,
    is_active: p.data.isActive,
  });
  if (error) return fail(error.code === "23505" ? "A category with that URL slug already exists." : dbError(error));
  refreshCategories();
  return ok("Category created.");
}

export async function updateCategoryAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const id = uuid.safeParse(str(fd, "categoryId"));
  const p = categoryInput(fd);
  if (!id.success) return fail("Invalid request.");
  if (!p.success) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .update({
      name: p.data.name,
      slug: p.data.slug,
      description: p.data.description || null,
      sort_order: p.data.sortOrder,
      is_active: p.data.isActive,
    })
    .eq("id", id.data)
    .select("id");
  if (error) return fail(error.code === "23505" ? "A category with that URL slug already exists." : dbError(error));
  if (!data?.length) return fail("Category not found.");
  refreshCategories();
  return ok("Category saved.");
}

export async function deleteCategoryAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const id = uuid.safeParse(str(fd, "categoryId"));
  if (!id.success) return fail("Invalid request.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").delete().eq("id", id.data).select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Category not found.");
  refreshCategories();
  return ok("Category deleted.");
}

// ---------------------------------------------------------------- announcements

const announcementSchema = z.object({
  title: z.string().trim().min(3, "At least 3 characters.").max(200),
  body: z.string().trim().max(2000),
  audience: z.enum(["everyone", "student", "teacher", "admin"]),
});

export async function sendAnnouncementAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = announcementSchema.safeParse({ title: str(fd, "title"), body: str(fd, "body"), audience: str(fd, "audience") });
  if (!p.success) return fail(p.error);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_send_announcement", {
    _title: p.data.title,
    _body: p.data.body,
    _audience: p.data.audience === "everyone" ? null : p.data.audience,
  });
  if (error) return fail(dbError(error));
  revalidatePath("/admin/audit-logs");
  return ok(`Announcement sent to ${data ?? 0} ${data === 1 ? "person" : "people"}.`);
}
