"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { safeFileName, fileExtension, formatBytes } from "@/features/assessments/files";
import { COURSE_TAGS } from "@/features/courses/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { canAccessPortal } from "@/lib/permissions/roles";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import {
  assignmentSchema,
  courseDetailsSchema,
  lessonCreateSchema,
  lessonUpdateSchema,
  liveClassSchema,
  newCourseSchema,
  pricingSchema,
  questionSchema,
  quizSettingsSchema,
  resourceLinkSchema,
  sectionSchema,
  type ActionState,
} from "./schemas";

/*
 * Authorization: every action checks the caller is an active teacher/admin
 * here, and the database re-checks course ownership through RLS and the
 * workflow functions. Updates that RLS filters out affect 0 rows, so writes
 * use .select() and treat "no rows" as "not allowed".
 */

const uuid = z.uuid();
type Ok<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const NOT_ALLOWED = "You can't change this course.";
const GENERIC = "Something went wrong. Please try again.";

async function teacher() {
  const user = await getCurrentUser();
  if (!user || user.status !== "active" || !canAccessPortal(user.roles, "teacher")) return null;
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

function dbError(error: { code?: string; message: string }): string {
  if (error.code === "P0001" || error.code === "22023") return error.message;
  if (error.code === "42501") return NOT_ALLOWED;
  if (error.code === "23503") return "This item is in use (for example it has student submissions or attempts) and can't be deleted.";
  if (error.code === "23505") return "That already exists.";
  return GENERIC;
}

/** Re-render teacher pages; refresh public caches if the course is live. */
async function touched(courseId: string) {
  revalidatePath(`/teacher/courses/${courseId}`, "layout");
  revalidatePath("/teacher/courses");
  const supabase = await createClient();
  const { data } = await supabase.from("courses").select("slug, status").eq("id", courseId).maybeSingle();
  if (data?.status === "published") {
    updateTag(COURSE_TAGS.catalog);
    updateTag(COURSE_TAGS.course(data.slug));
  }
}

/* ------------------------------------------------------------------ */
/* Courses                                                             */
/* ------------------------------------------------------------------ */

export async function createCourseAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await teacher())) return fail("Only teachers can create courses.");
  const parsed = newCourseSchema.safeParse({ title: str(fd, "title"), categoryId: str(fd, "categoryId") });
  if (!parsed.success) return fail(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_course_draft", {
    _title: parsed.data.title,
    _category_id: parsed.data.categoryId,
  });
  if (error || !data) return fail(error ? dbError(error) : GENERIC);
  revalidatePath("/teacher/courses");
  redirect(`/teacher/courses/${data}`);
}

export async function updateCourseDetailsAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await teacher())) return fail(NOT_ALLOWED);
  const parsed = courseDetailsSchema.safeParse(Object.fromEntries(["courseId", "title", "categoryId", "level", "format", "language", "shortDescription", "description", "outcomes", "prerequisites", "durationMinutes", "visibility"].map((k) => [k, str(fd, k)])));
  if (!parsed.success) return fail(parsed.error);
  const v = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .update({
      title: v.title,
      category_id: v.categoryId,
      level: v.level,
      format: v.format,
      language: v.language,
      short_description: v.shortDescription,
      description: v.description,
      outcomes: v.outcomes,
      prerequisites: v.prerequisites,
      duration_minutes: v.durationMinutes,
      visibility: v.visibility,
    })
    .eq("id", v.courseId)
    .select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail(NOT_ALLOWED);
  await touched(v.courseId);
  return { status: "success", message: "Course details saved." };
}

const IMAGE_TYPES = ["jpg", "jpeg", "png", "webp"];
const MAX_THUMB = 5 * 1024 * 1024;

export async function createThumbnailUploadAction(input: { courseId: string; fileName: string; fileSize: number }): Promise<Ok<{ path: string; token: string }>> {
  if (!(await teacher()) || !uuid.safeParse(input.courseId).success) return { ok: false, error: NOT_ALLOWED };
  const ext = fileExtension(input.fileName);
  if (!IMAGE_TYPES.includes(ext)) return { ok: false, error: "Use a JPG, PNG or WebP image." };
  if (!(input.fileSize > 0 && input.fileSize <= MAX_THUMB)) return { ok: false, error: `The image must be ${formatBytes(MAX_THUMB)} or smaller.` };
  if (!(await canEditCourse(input.courseId))) return { ok: false, error: NOT_ALLOWED };
  const path = `${input.courseId}/${randomUUID()}.${ext === "jpeg" ? "jpg" : ext}`;
  const { data, error } = await createAdminClient().storage.from("course-thumbnails").createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "Couldn't prepare the upload." };
  return { ok: true, path, token: data.token };
}

export async function setThumbnailAction(input: { courseId: string; path: string }): Promise<Ok> {
  if (!(await teacher()) || !uuid.safeParse(input.courseId).success) return { ok: false, error: NOT_ALLOWED };
  const prefix = `${input.courseId}/`;
  const name = input.path.slice(prefix.length);
  if (!input.path.startsWith(prefix) || !/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(name)) return { ok: false, error: "Invalid image." };
  const admin = createAdminClient();
  const { data: listed } = await admin.storage.from("course-thumbnails").list(input.courseId, { search: name, limit: 1 });
  const obj = listed?.find((o) => o.name === name);
  if (!obj || Number(obj.metadata?.size ?? 0) > MAX_THUMB) return { ok: false, error: "The upload didn't finish. Try again." };

  const supabase = await createClient();
  const { data: before } = await supabase.from("courses").select("thumbnail_path").eq("id", input.courseId).maybeSingle();
  const { data, error } = await supabase.from("courses").update({ thumbnail_path: input.path }).eq("id", input.courseId).select("id");
  if (error || !data?.length) {
    await admin.storage.from("course-thumbnails").remove([input.path]);
    return { ok: false, error: error ? dbError(error) : NOT_ALLOWED };
  }
  if (before?.thumbnail_path && before.thumbnail_path !== input.path && before.thumbnail_path.startsWith(prefix)) {
    await admin.storage.from("course-thumbnails").remove([before.thumbnail_path]);
  }
  await touched(input.courseId);
  return { ok: true };
}

export async function submitForReviewAction(courseId: string): Promise<Ok> {
  if (!(await teacher()) || !uuid.safeParse(courseId).success) return { ok: false, error: NOT_ALLOWED };
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_course_for_review", { _course_id: courseId });
  if (error) return { ok: false, error: dbError(error) };
  await touched(courseId);
  return { ok: true };
}

export async function withdrawFromReviewAction(courseId: string): Promise<Ok> {
  if (!(await teacher()) || !uuid.safeParse(courseId).success) return { ok: false, error: NOT_ALLOWED };
  const supabase = await createClient();
  const { data, error } = await supabase.from("courses").update({ status: "draft" }).eq("id", courseId).eq("status", "in_review").select("id");
  if (error) return { ok: false, error: dbError(error) };
  if (!data?.length) return { ok: false, error: "This course isn't waiting for review." };
  await touched(courseId);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Pricing                                                             */
/* ------------------------------------------------------------------ */

export async function savePricingAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await teacher())) return fail(NOT_ALLOWED);
  const parsed = pricingSchema.safeParse({
    courseId: str(fd, "courseId"),
    price: str(fd, "price"),
    salePrice: str(fd, "salePrice"),
    accessType: str(fd, "accessType"),
    validityDays: str(fd, "validityDays"),
  });
  if (!parsed.success) return fail(parsed.error);
  const v = parsed.data;
  const row = {
    price_minor: v.price!,
    sale_price_minor: v.salePrice,
    access_type: v.accessType,
    validity_days: v.accessType === "fixed_validity" ? v.validityDays : null,
  };
  const supabase = await createClient();
  const { data: existing } = await supabase.from("course_pricing").select("id").eq("course_id", v.courseId).eq("is_active", true).maybeSingle();
  const res = existing
    ? await supabase.from("course_pricing").update(row).eq("id", existing.id).select("id")
    : await supabase.from("course_pricing").insert({ course_id: v.courseId, ...row }).select("id");
  if (res.error) return fail(dbError(res.error));
  if (!res.data?.length) return fail("Pricing of a published course can only be changed by an admin.");
  await touched(v.courseId);
  return { status: "success", message: "Pricing saved." };
}

/* ------------------------------------------------------------------ */
/* Curriculum                                                          */
/* ------------------------------------------------------------------ */

async function nextSortOrder(table: "course_sections" | "lessons", parentId: string) {
  const supabase = await createClient();
  const { data } =
    table === "course_sections"
      ? await supabase.from("course_sections").select("sort_order").eq("course_id", parentId).order("sort_order", { ascending: false }).limit(1)
      : await supabase.from("lessons").select("sort_order").eq("section_id", parentId).order("sort_order", { ascending: false }).limit(1);
  return (data?.[0]?.sort_order ?? 0) + 1;
}

export async function addSectionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await teacher())) return fail(NOT_ALLOWED);
  const parsed = sectionSchema.safeParse({ courseId: str(fd, "courseId"), title: str(fd, "title") });
  if (!parsed.success) return fail(parsed.error);
  const supabase = await createClient();
  const sort = await nextSortOrder("course_sections", parsed.data.courseId);
  const { error } = await supabase
    .from("course_sections")
    .insert({ course_id: parsed.data.courseId, title: parsed.data.title, sort_order: sort });
  if (error) return fail(dbError(error));
  await touched(parsed.data.courseId);
  return { status: "success", message: "Section added." };
}

const sectionPatch = z.object({
  courseId: uuid,
  sectionId: uuid,
  title: z.string().trim().min(1).max(160).optional(),
  published: z.boolean().optional(),
});

export async function updateSectionAction(input: z.input<typeof sectionPatch>): Promise<Ok> {
  if (!(await teacher())) return { ok: false, error: NOT_ALLOWED };
  const p = sectionPatch.safeParse(input);
  if (!p.success) return { ok: false, error: "Enter a title." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_sections")
    .update({ ...(p.data.title !== undefined ? { title: p.data.title } : {}), ...(p.data.published !== undefined ? { is_published: p.data.published } : {}) })
    .eq("id", p.data.sectionId)
    .eq("course_id", p.data.courseId)
    .select("id");
  if (error) return { ok: false, error: dbError(error) };
  if (!data?.length) return { ok: false, error: NOT_ALLOWED };
  await touched(p.data.courseId);
  return { ok: true };
}

export async function deleteSectionAction(courseId: string, sectionId: string): Promise<Ok> {
  if (!(await teacher()) || !uuid.safeParse(courseId).success || !uuid.safeParse(sectionId).success) return { ok: false, error: NOT_ALLOWED };
  const supabase = await createClient();
  const { data, error } = await supabase.from("course_sections").delete().eq("id", sectionId).eq("course_id", courseId).select("id");
  if (error) return { ok: false, error: dbError(error) };
  if (!data?.length) return { ok: false, error: NOT_ALLOWED };
  await touched(courseId);
  return { ok: true };
}

/** Move an item up/down among its siblings and renumber 1..n. */
async function reorder(table: "course_sections" | "lessons", parentId: string, id: string, dir: "up" | "down") {
  const supabase = await createClient();
  const { data: rows } =
    table === "course_sections"
      ? await supabase.from("course_sections").select("id").eq("course_id", parentId).order("sort_order").order("created_at")
      : await supabase.from("lessons").select("id").eq("section_id", parentId).order("sort_order").order("created_at");
  const ids = (rows ?? []).map((r) => r.id);
  const i = ids.indexOf(id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return true;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  const results = await Promise.all(ids.map((rid, idx) => supabase.from(table).update({ sort_order: idx + 1 }).eq("id", rid).select("id")));
  return results.every((r) => !r.error && r.data?.length);
}

export async function moveSectionAction(courseId: string, sectionId: string, dir: "up" | "down"): Promise<Ok> {
  if (!(await teacher()) || !uuid.safeParse(courseId).success || !uuid.safeParse(sectionId).success) return { ok: false, error: NOT_ALLOWED };
  if (!(await reorder("course_sections", courseId, sectionId, dir))) return { ok: false, error: NOT_ALLOWED };
  await touched(courseId);
  return { ok: true };
}

export async function moveLessonAction(courseId: string, sectionId: string, lessonId: string, dir: "up" | "down"): Promise<Ok> {
  if (!(await teacher()) || ![courseId, sectionId, lessonId].every((x) => uuid.safeParse(x).success)) return { ok: false, error: NOT_ALLOWED };
  if (!(await reorder("lessons", sectionId, lessonId, dir))) return { ok: false, error: NOT_ALLOWED };
  await touched(courseId);
  return { ok: true };
}

export async function addLessonAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await teacher())) return fail(NOT_ALLOWED);
  const parsed = lessonCreateSchema.safeParse({
    courseId: str(fd, "courseId"),
    sectionId: str(fd, "sectionId"),
    title: str(fd, "title"),
    lessonType: str(fd, "lessonType") || "video",
  });
  if (!parsed.success) return fail(parsed.error);
  const v = parsed.data;
  const supabase = await createClient();
  const { data: section } = await supabase.from("course_sections").select("id").eq("id", v.sectionId).eq("course_id", v.courseId).maybeSingle();
  if (!section) return fail(NOT_ALLOWED);
  const sort = await nextSortOrder("lessons", v.sectionId);
  const { data, error } = await supabase
    .from("lessons")
    .insert({ section_id: v.sectionId, title: v.title, lesson_type: v.lessonType, sort_order: sort, status: "draft" })
    .select("id")
    .single();
  if (error || !data) return fail(error ? dbError(error) : NOT_ALLOWED);
  await touched(v.courseId);
  redirect(`/teacher/courses/${v.courseId}/lessons/${data.id}`);
}

export async function updateLessonAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await teacher())) return fail(NOT_ALLOWED);
  const keys = ["courseId", "lessonId", "title", "lessonType", "videoUrl", "summary", "body", "embedUrl", "durationMinutes", "isPreview", "isRequired", "published"];
  const parsed = lessonUpdateSchema.safeParse(Object.fromEntries(keys.map((k) => [k, str(fd, k)])));
  if (!parsed.success) return fail(parsed.error);
  const v = parsed.data;
  const supabase = await createClient();
  const { data: owned } = await supabase
    .from("lessons")
    .select("id, course_sections!inner(course_id)")
    .eq("id", v.lessonId)
    .eq("course_sections.course_id", v.courseId)
    .maybeSingle();
  if (!owned) return fail(NOT_ALLOWED);
  const { data, error } = await supabase
    .from("lessons")
    .update({
      title: v.title,
      lesson_type: v.lessonType,
      content_json: v.content as Json,
      video_provider: v.videoProvider,
      video_asset_id: v.videoId,
      duration_seconds: v.durationSeconds,
      is_preview: v.isPreview,
      is_required: v.isRequired,
      status: v.published ? "published" : "draft",
    })
    .eq("id", v.lessonId)
    .select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail(NOT_ALLOWED);
  await touched(v.courseId);
  return { status: "success", message: "Lesson saved." };
}

export async function deleteLessonAction(courseId: string, lessonId: string): Promise<Ok> {
  if (!(await teacher()) || !uuid.safeParse(courseId).success || !uuid.safeParse(lessonId).success) return { ok: false, error: NOT_ALLOWED };
  const supabase = await createClient();
  const { data: files } = await supabase.from("lesson_resources").select("storage_path").eq("lesson_id", lessonId);
  const { data, error } = await supabase.from("lessons").delete().eq("id", lessonId).select("id");
  if (error) return { ok: false, error: dbError(error) };
  if (!data?.length) return { ok: false, error: NOT_ALLOWED };
  const paths = (files ?? []).map((f) => f.storage_path).filter((p): p is string => Boolean(p));
  if (paths.length) await createAdminClient().storage.from("course-resources").remove(paths);
  await touched(courseId);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Lesson resources                                                    */
/* ------------------------------------------------------------------ */

const RESOURCE_TYPES = ["pdf", "zip", "png", "jpg", "jpeg", "webp", "docx", "xlsx", "pptx", "txt", "csv", "md", "py", "js", "ts", "ipynb"];
const MAX_RESOURCE = 50 * 1024 * 1024;

/** Caller may edit the course (instructor or admin). */
async function canEditCourse(courseId: string) {
  const supabase = await createClient();
  const [{ data: mine }, { data: admin }] = await Promise.all([
    supabase.rpc("is_course_instructor", { _course_id: courseId }),
    supabase.rpc("is_admin"),
  ]);
  return Boolean(mine || admin);
}

/** Lesson belongs to the course AND the caller may edit it. */
async function lessonInCourse(courseId: string, lessonId: string) {
  if (!(await canEditCourse(courseId))) return false;
  const supabase = await createClient();
  const { data } = await supabase
    .from("lessons")
    .select("id, course_sections!inner(course_id)")
    .eq("id", lessonId)
    .eq("course_sections.course_id", courseId)
    .maybeSingle();
  return Boolean(data);
}

export async function addResourceLinkAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await teacher())) return fail(NOT_ALLOWED);
  const parsed = resourceLinkSchema.safeParse({ courseId: str(fd, "courseId"), lessonId: str(fd, "lessonId"), title: str(fd, "title"), url: str(fd, "url") });
  if (!parsed.success) return fail(parsed.error);
  const v = parsed.data;
  if (!(await lessonInCourse(v.courseId, v.lessonId))) return fail(NOT_ALLOWED);
  const supabase = await createClient();
  const { error } = await supabase.from("lesson_resources").insert({ lesson_id: v.lessonId, title: v.title, external_url: v.url });
  if (error) return fail(dbError(error));
  await touched(v.courseId);
  return { status: "success", message: "Link added." };
}

export async function createResourceUploadAction(input: { courseId: string; lessonId: string; fileName: string; fileSize: number }): Promise<Ok<{ path: string; token: string }>> {
  if (!(await teacher()) || !uuid.safeParse(input.courseId).success || !uuid.safeParse(input.lessonId).success) return { ok: false, error: NOT_ALLOWED };
  const ext = fileExtension(input.fileName);
  if (!RESOURCE_TYPES.includes(ext)) return { ok: false, error: `Allowed file types: ${RESOURCE_TYPES.join(", ")}.` };
  if (!(input.fileSize > 0 && input.fileSize <= MAX_RESOURCE)) return { ok: false, error: `Files must be ${formatBytes(MAX_RESOURCE)} or smaller.` };
  if (!(await lessonInCourse(input.courseId, input.lessonId))) return { ok: false, error: NOT_ALLOWED };
  const path = `${input.courseId}/${input.lessonId}/${randomUUID()}-${safeFileName(input.fileName)}`;
  const { data, error } = await createAdminClient().storage.from("course-resources").createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "Couldn't prepare the upload." };
  return { ok: true, path, token: data.token };
}

const resourceFile = z.object({
  courseId: uuid,
  lessonId: uuid,
  path: z.string().max(512),
  title: z.string().trim().min(1).max(160),
  downloadable: z.boolean(),
});

export async function addResourceFileAction(input: z.input<typeof resourceFile>): Promise<Ok> {
  if (!(await teacher())) return { ok: false, error: NOT_ALLOWED };
  const p = resourceFile.safeParse(input);
  if (!p.success) return { ok: false, error: "Invalid file." };
  const v = p.data;
  const folder = `${v.courseId}/${v.lessonId}`;
  if (!v.path.startsWith(`${folder}/`) || v.path.includes("..")) return { ok: false, error: "Invalid file." };
  const admin = createAdminClient();
  const name = v.path.slice(folder.length + 1);
  const { data: listed } = await admin.storage.from("course-resources").list(folder, { search: name, limit: 1 });
  const obj = listed?.find((o) => o.name === name);
  if (!obj) return { ok: false, error: "The upload didn't finish. Try again." };
  const supabase = await createClient();
  const { error } = await supabase.from("lesson_resources").insert({
    lesson_id: v.lessonId,
    title: v.title,
    storage_path: v.path,
    file_size: Number(obj.metadata?.size ?? 0) || null,
    mime_type: typeof obj.metadata?.mimetype === "string" ? obj.metadata.mimetype.slice(0, 120) : null,
    is_downloadable: v.downloadable,
  });
  if (error) {
    await admin.storage.from("course-resources").remove([v.path]);
    return { ok: false, error: dbError(error) };
  }
  await touched(v.courseId);
  return { ok: true };
}

export async function deleteResourceAction(courseId: string, resourceId: string): Promise<Ok> {
  if (!(await teacher()) || !uuid.safeParse(courseId).success || !uuid.safeParse(resourceId).success) return { ok: false, error: NOT_ALLOWED };
  const supabase = await createClient();
  const { data, error } = await supabase.from("lesson_resources").delete().eq("id", resourceId).select("storage_path");
  if (error) return { ok: false, error: dbError(error) };
  if (!data?.length) return { ok: false, error: NOT_ALLOWED };
  if (data[0].storage_path) await createAdminClient().storage.from("course-resources").remove([data[0].storage_path]);
  await touched(courseId);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Assignments                                                         */
/* ------------------------------------------------------------------ */

export async function saveAssignmentAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await teacher();
  if (!user) return fail(NOT_ALLOWED);
  const keys = ["courseId", "assignmentId", "title", "instructions", "lessonId", "dueAt", "timezone", "maxScore", "allowedFileTypes", "maxFileMb", "allowText", "allowLate", "allowResubmission", "published"];
  const parsed = assignmentSchema.safeParse(Object.fromEntries(keys.map((k) => [k, str(fd, k)])));
  if (!parsed.success) return fail(parsed.error);
  const v = parsed.data;
  const row = {
    title: v.title,
    instructions: v.instructions,
    lesson_id: v.lessonId || null,
    due_at: v.dueIso,
    max_score: v.maxScore,
    allowed_file_types: v.allowedFileTypes,
    max_file_size: v.maxFileBytes,
    allow_text: v.allowText,
    allow_late: v.allowLate,
    allow_resubmission: v.allowResubmission,
    is_published: v.published,
  };
  const supabase = await createClient();
  const res = v.assignmentId
    ? await supabase.from("assignments").update(row).eq("id", v.assignmentId).eq("course_id", v.courseId).select("id")
    : await supabase.from("assignments").insert({ ...row, course_id: v.courseId, created_by: user.id }).select("id");
  if (res.error) return fail(dbError(res.error));
  if (!res.data?.length) return fail(NOT_ALLOWED);
  revalidatePath(`/teacher/courses/${v.courseId}`, "layout");
  if (!v.assignmentId) redirect(`/teacher/courses/${v.courseId}/assessments`);
  return { status: "success", message: "Assignment saved." };
}

export async function deleteAssignmentAction(courseId: string, assignmentId: string): Promise<Ok> {
  if (!(await teacher()) || !uuid.safeParse(courseId).success || !uuid.safeParse(assignmentId).success) return { ok: false, error: NOT_ALLOWED };
  const supabase = await createClient();
  const { data, error } = await supabase.from("assignments").delete().eq("id", assignmentId).eq("course_id", courseId).select("id");
  if (error) return { ok: false, error: dbError(error) };
  if (!data?.length) return { ok: false, error: NOT_ALLOWED };
  revalidatePath(`/teacher/courses/${courseId}`, "layout");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Quizzes                                                             */
/* ------------------------------------------------------------------ */

export async function saveQuizSettingsAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await teacher();
  if (!user) return fail(NOT_ALLOWED);
  const keys = ["courseId", "quizId", "title", "instructions", "lessonId", "timeLimitMinutes", "passPercentage", "maxAttempts", "shuffle", "published"];
  const parsed = quizSettingsSchema.safeParse(Object.fromEntries(keys.map((k) => [k, str(fd, k)])));
  if (!parsed.success) return fail(parsed.error);
  const v = parsed.data;
  const supabase = await createClient();
  if (v.published && v.quizId) {
    const { count } = await supabase.from("quiz_questions").select("id", { count: "exact", head: true }).eq("quiz_id", v.quizId);
    if (!count) return fail("Add at least one question before publishing.");
  }
  const row = {
    title: v.title,
    instructions: v.instructions,
    lesson_id: v.lessonId || null,
    time_limit_seconds: v.timeLimitMinutes === null ? null : v.timeLimitMinutes * 60,
    pass_percentage: v.passPercentage,
    max_attempts: v.maxAttempts,
    shuffle_questions: v.shuffle,
    is_published: v.quizId ? v.published : false,
  };
  const res = v.quizId
    ? await supabase.from("quizzes").update(row).eq("id", v.quizId).eq("course_id", v.courseId).select("id")
    : await supabase.from("quizzes").insert({ ...row, course_id: v.courseId, created_by: user.id }).select("id");
  if (res.error) return fail(dbError(res.error));
  if (!res.data?.length) return fail(NOT_ALLOWED);
  revalidatePath(`/teacher/courses/${v.courseId}`, "layout");
  if (!v.quizId) redirect(`/teacher/courses/${v.courseId}/quizzes/${res.data[0].id}`);
  return { status: "success", message: "Quiz settings saved." };
}

export async function saveQuestionAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await teacher())) return fail(NOT_ALLOWED);
  const parsed = questionSchema.safeParse({
    courseId: str(fd, "courseId"),
    quizId: str(fd, "quizId"),
    questionId: str(fd, "questionId"),
    type: str(fd, "type"),
    prompt: str(fd, "prompt"),
    options: fd.getAll("option").map(String),
    correct: fd.getAll("correct").map(String),
    explanation: str(fd, "explanation"),
    points: str(fd, "points") || "1",
  });
  if (!parsed.success) return fail(parsed.error);
  const v = parsed.data;
  const supabase = await createClient();
  const { data: quiz } = await supabase.from("quizzes").select("id").eq("id", v.quizId).eq("course_id", v.courseId).maybeSingle();
  if (!quiz) return fail(NOT_ALLOWED);
  const row = {
    question_type: v.type,
    prompt: v.prompt,
    options_json: v.options as Json,
    correct_answer_json: v.correct as Json,
    explanation: v.explanation.trim() || null,
    points: v.points,
  };
  let res;
  if (v.questionId) {
    res = await supabase.from("quiz_questions").update(row).eq("id", v.questionId).eq("quiz_id", v.quizId).select("id");
  } else {
    const { data: last } = await supabase.from("quiz_questions").select("sort_order").eq("quiz_id", v.quizId).order("sort_order", { ascending: false }).limit(1);
    res = await supabase.from("quiz_questions").insert({ ...row, quiz_id: v.quizId, sort_order: (last?.[0]?.sort_order ?? 0) + 1 }).select("id");
  }
  if (res.error) return fail(dbError(res.error));
  if (!res.data?.length) return fail(NOT_ALLOWED);
  revalidatePath(`/teacher/courses/${v.courseId}/quizzes/${v.quizId}`);
  return { status: "success", message: v.questionId ? "Question updated." : "Question added." };
}

export async function deleteQuestionAction(courseId: string, quizId: string, questionId: string): Promise<Ok> {
  if (!(await teacher()) || ![courseId, quizId, questionId].every((x) => uuid.safeParse(x).success)) return { ok: false, error: NOT_ALLOWED };
  const supabase = await createClient();
  const { count } = await supabase.from("quiz_questions").select("id", { count: "exact", head: true }).eq("quiz_id", quizId);
  const { data: quiz } = await supabase.from("quizzes").select("is_published").eq("id", quizId).eq("course_id", courseId).maybeSingle();
  if (!quiz) return { ok: false, error: NOT_ALLOWED };
  if (quiz.is_published && (count ?? 0) <= 1) return { ok: false, error: "A published quiz needs at least one question. Unpublish it first." };
  const { data, error } = await supabase.from("quiz_questions").delete().eq("id", questionId).eq("quiz_id", quizId).select("id");
  if (error) return { ok: false, error: dbError(error) };
  if (!data?.length) return { ok: false, error: NOT_ALLOWED };
  revalidatePath(`/teacher/courses/${courseId}/quizzes/${quizId}`);
  return { ok: true };
}

export async function deleteQuizAction(courseId: string, quizId: string): Promise<Ok> {
  if (!(await teacher()) || !uuid.safeParse(courseId).success || !uuid.safeParse(quizId).success) return { ok: false, error: NOT_ALLOWED };
  const supabase = await createClient();
  const { data, error } = await supabase.from("quizzes").delete().eq("id", quizId).eq("course_id", courseId).select("id");
  if (error) return { ok: false, error: dbError(error) };
  if (!data?.length) return { ok: false, error: NOT_ALLOWED };
  revalidatePath(`/teacher/courses/${courseId}`, "layout");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Live classes                                                        */
/* ------------------------------------------------------------------ */

export async function saveLiveClassAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await teacher())) return fail(NOT_ALLOWED);
  const keys = ["liveClassId", "courseId", "title", "description", "startsAt", "durationMinutes", "timezone", "provider", "meetingUrl"];
  const parsed = liveClassSchema.safeParse(Object.fromEntries(keys.map((k) => [k, str(fd, k)])));
  if (!parsed.success) return fail(parsed.error);
  const v = parsed.data;
  const row = {
    title: v.title,
    description: v.description,
    starts_at: v.startIso,
    ends_at: v.endIso,
    timezone: v.timezone,
    meeting_provider: v.provider,
    meeting_url: v.meetingUrl,
  };
  const supabase = await createClient();
  const res = v.liveClassId
    ? await supabase.from("live_classes").update(row).eq("id", v.liveClassId).select("id")
    : await supabase.from("live_classes").insert({ ...row, course_id: v.courseId }).select("id");
  if (res.error) return fail(dbError(res.error));
  if (!res.data?.length) return fail(NOT_ALLOWED);
  revalidatePath("/teacher/live-classes");
  if (!v.liveClassId) redirect("/teacher/live-classes");
  return { status: "success", message: "Live class updated. Enrolled students were notified if the time changed." };
}

export async function saveRecordingAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await teacher())) return fail(NOT_ALLOWED);
  const parsed = z
    .object({ liveClassId: uuid, recordingUrl: z.union([z.literal(""), z.string().trim().regex(/^https:\/\/\S+$/, "Use a full https:// link").max(1000)]) })
    .safeParse({ liveClassId: str(fd, "liveClassId"), recordingUrl: str(fd, "recordingUrl").trim() });
  if (!parsed.success) return fail(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("live_classes").update({ recording_url: parsed.data.recordingUrl || null }).eq("id", parsed.data.liveClassId).select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail(NOT_ALLOWED);
  revalidatePath(`/teacher/live-classes/${parsed.data.liveClassId}`);
  return { status: "success", message: parsed.data.recordingUrl ? "Recording link shared with enrolled students." : "Recording link removed." };
}

export async function cancelLiveClassAction(id: string): Promise<Ok> {
  if (!(await teacher()) || !uuid.safeParse(id).success) return { ok: false, error: NOT_ALLOWED };
  const supabase = await createClient();
  const { data, error } = await supabase.from("live_classes").update({ status: "cancelled" }).eq("id", id).eq("status", "scheduled").select("id");
  if (error) return { ok: false, error: dbError(error) };
  if (!data?.length) return { ok: false, error: NOT_ALLOWED };
  revalidatePath("/teacher/live-classes");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Admin: review queue                                                 */
/* ------------------------------------------------------------------ */

export async function reviewCourseAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || user.status !== "active" || !canAccessPortal(user.roles, "admin")) return fail("Only admins can review courses.");
  const p = z
    .object({ courseId: uuid, decision: z.enum(["approve", "reject"]), note: z.string().max(2000) })
    .safeParse({ courseId: str(fd, "courseId"), decision: str(fd, "decision"), note: str(fd, "note") });
  if (!p.success) return fail("Invalid request.");
  if (p.data.decision === "reject" && p.data.note.trim().length < 5) return fail("Tell the teacher what to change.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("review_course", {
    _course_id: p.data.courseId,
    _approve: p.data.decision === "approve",
    _note: p.data.note,
  });
  if (error) return fail(dbError(error));
  updateTag(COURSE_TAGS.catalog);
  const { data } = await supabase.from("courses").select("slug").eq("id", p.data.courseId).maybeSingle();
  if (data) updateTag(COURSE_TAGS.course(data.slug));
  revalidatePath("/admin/reviews");
  return { status: "success", message: p.data.decision === "approve" ? "Course published." : "Sent back to the teacher." };
}
