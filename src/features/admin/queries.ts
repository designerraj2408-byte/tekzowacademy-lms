import "server-only";

import { createClient } from "@/lib/supabase/server";
import {
  AUDIT_PAGE_SIZE,
  USERS_PAGE_SIZE,
  type AuditFilters,
  type CourseFilters,
  type UserFilters,
} from "./params";

/*
 * Reads run as the signed-in admin. Every admin_* function re-checks
 * is_admin() in the database, and tables are filtered by admin RLS policies,
 * so a non-admin calling these gets an error or no rows, never data.
 */

export async function listUsers(f: UserFilters) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_users", {
    _search: f.q || null,
    _role: f.role,
    _status: f.status,
    _limit: USERS_PAGE_SIZE,
    _offset: (f.page - 1) * USERS_PAGE_SIZE,
  });
  if (error) throw new Error(`Failed to load users: ${error.message}`);
  const rows = data ?? [];
  return { rows, total: Number(rows[0]?.total_count ?? 0) };
}

export async function getUserDetail(userId: string) {
  const supabase = await createClient();
  const [user, enrollments, courses] = await Promise.all([
    supabase.rpc("admin_get_user", { _user_id: userId }),
    supabase
      .from("enrollments")
      .select("id, status, source, enrolled_at, expires_at, courses(id, title, status)")
      .eq("student_id", userId)
      .order("enrolled_at", { ascending: false }),
    supabase.from("courses").select("id, title, status").neq("status", "archived").order("title"),
  ]);
  if (user.error) throw new Error(`Failed to load user: ${user.error.message}`);
  const profile = user.data?.[0];
  if (!profile) return null;
  return { profile, enrollments: enrollments.data ?? [], courses: courses.data ?? [] };
}

export async function listCoursesAdmin(f: CourseFilters) {
  const supabase = await createClient();
  let query = supabase
    .from("courses")
    .select("id, title, slug, status, updated_at, published_at, categories(name), course_instructors(profiles(full_name))")
    .order("updated_at", { ascending: false })
    .limit(200);
  if (f.status) query = query.eq("status", f.status);
  if (f.q) query = query.ilike("title", `%${f.q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`);
  const [{ data, error }, enrol] = await Promise.all([
    query,
    supabase.from("enrollments").select("course_id").eq("status", "active"),
  ]);
  if (error) throw new Error(`Failed to load courses: ${error.message}`);
  const counts = new Map<string, number>();
  for (const e of enrol.data ?? []) counts.set(e.course_id, (counts.get(e.course_id) ?? 0) + 1);
  return (data ?? []).map((c) => ({
    ...c,
    teachers: c.course_instructors.map((i) => i.profiles?.full_name || "Teacher"),
    activeStudents: counts.get(c.id) ?? 0,
  }));
}

export async function getCourseAdmin(courseId: string) {
  const supabase = await createClient();
  const [course, instructors, teachers, readiness, enrol] = await Promise.all([
    supabase
      .from("courses")
      .select("id, title, slug, status, visibility, created_at, updated_at, published_at, categories(name)")
      .eq("id", courseId)
      .maybeSingle(),
    supabase
      .from("course_instructors")
      .select("instructor_id, profiles(full_name)")
      .eq("course_id", courseId)
      .order("sort_order"),
    supabase.rpc("admin_list_users", { _role: "teacher", _status: "active", _limit: 100 }),
    supabase.rpc("course_readiness", { _course_id: courseId }),
    supabase.from("enrollments").select("id", { count: "exact", head: true }).eq("course_id", courseId).eq("status", "active"),
  ]);
  if (course.error) throw new Error(`Failed to load course: ${course.error.message}`);
  if (!course.data) return null;
  const assigned = new Set((instructors.data ?? []).map((i) => i.instructor_id));
  return {
    course: course.data,
    instructors: (instructors.data ?? []).map((i) => ({ id: i.instructor_id, name: i.profiles?.full_name || "Teacher" })),
    availableTeachers: (teachers.data ?? [])
      .filter((t) => !assigned.has(t.id))
      .map((t) => ({ id: t.id, label: `${t.full_name || "Unnamed"} (${t.email})` })),
    missing: readiness.data ?? [],
    activeStudents: enrol.count ?? 0,
  };
}

export async function listCategoriesAdmin() {
  const supabase = await createClient();
  const [{ data, error }, courses] = await Promise.all([
    supabase.from("categories").select("id, name, slug, description, sort_order, is_active").order("sort_order").order("name"),
    supabase.from("courses").select("category_id"),
  ]);
  if (error) throw new Error(`Failed to load categories: ${error.message}`);
  const counts = new Map<string, number>();
  for (const c of courses.data ?? []) counts.set(c.category_id, (counts.get(c.category_id) ?? 0) + 1);
  return (data ?? []).map((c) => ({ ...c, courseCount: counts.get(c.id) ?? 0 }));
}

export async function listAuditLogs(f: AuditFilters) {
  const supabase = await createClient();
  let query = supabase
    .from("audit_logs")
    .select("id, action, entity_type, entity_id, metadata_json, created_at, actor:profiles(full_name)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((f.page - 1) * AUDIT_PAGE_SIZE, f.page * AUDIT_PAGE_SIZE - 1);
  if (f.entity) query = query.eq("entity_type", f.entity);
  const { data, error, count } = await query;
  if (error) throw new Error(`Failed to load audit log: ${error.message}`);
  return { rows: data ?? [], total: count ?? 0 };
}

export async function getPlatformStats(from: string | null) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_get_stats", { _from: from });
  if (error) throw new Error(`Failed to load stats: ${error.message}`);
  return data?.[0] ?? null;
}

export async function getCourseReport(from: string | null) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_course_report", { _from: from });
  if (error) throw new Error(`Failed to load course report: ${error.message}`);
  return data ?? [];
}

export async function getTeacherReport(from: string | null) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_teacher_report", { _from: from });
  if (error) throw new Error(`Failed to load teacher report: ${error.message}`);
  return data ?? [];
}
