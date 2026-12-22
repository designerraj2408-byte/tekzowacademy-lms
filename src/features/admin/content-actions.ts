"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { MARKETING_TAGS } from "@/features/marketing/queries";
import type { ActionState } from "@/features/teaching/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { canAccessPortal } from "@/lib/permissions/roles";
import { createClient } from "@/lib/supabase/server";

/* Website content managed by admins: testimonials and learning paths. RLS re-checks is_admin(). */

async function admin() {
  const u = await getCurrentUser();
  return u && u.status === "active" && canAccessPortal(u.roles, "admin") ? u : null;
}
const NOT_ADMIN: ActionState = { status: "error", message: "Only active admins can do this." };
const s = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");
const lines = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 30);
const invalid = (e: z.ZodError): ActionState => ({ status: "error", message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(e).fieldErrors as Record<string, string[]> });
const dbFail = (code?: string): ActionState => ({ status: "error", message: code === "23505" ? "That URL slug is already used." : code === "42501" ? "You don't have permission to do that." : "Couldn't save. Please try again." });

// ---------------------------------------------------------------- testimonials

const testimonialSchema = z.object({
  name: z.string().trim().min(2, "Enter the student's name").max(80),
  role: z.string().trim().max(80),
  courseTitle: z.string().trim().max(120),
  quote: z.string().trim().min(20, "The testimonial is too short").max(1200),
  rating: z.union([z.literal(""), z.coerce.number().int().min(1).max(5)]),
  outcome: z.string().trim().max(120),
  sortOrder: z.coerce.number().int().min(-1000).max(1000),
});

function testimonialInput(fd: FormData) {
  return testimonialSchema.safeParse({ name: s(fd, "name"), role: s(fd, "role"), courseTitle: s(fd, "courseTitle"), quote: s(fd, "quote"), rating: s(fd, "rating"), outcome: s(fd, "outcome"), sortOrder: s(fd, "sortOrder") || 0 });
}

function refreshTestimonials() {
  revalidatePath("/admin/testimonials");
  updateTag(MARKETING_TAGS.testimonials);
}

export async function saveTestimonialAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = testimonialInput(fd);
  if (!p.success) return invalid(p.error);
  const id = s(fd, "testimonialId");
  if (id && !z.uuid().safeParse(id).success) return { status: "error", message: "Invalid request." };
  const row = { name: p.data.name, role: p.data.role, course_title: p.data.courseTitle, quote: p.data.quote, rating: p.data.rating === "" ? null : p.data.rating, outcome: p.data.outcome, sort_order: p.data.sortOrder, is_published: fd.get("isPublished") === "on" };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("testimonials").update(row).eq("id", id) : await supabase.from("testimonials").insert(row);
  if (error) return dbFail(error.code);
  refreshTestimonials();
  return { status: "success", message: id ? "Testimonial saved." : "Testimonial added." };
}

export async function deleteTestimonialAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const id = z.uuid().safeParse(s(fd, "testimonialId"));
  if (!id.success) return { status: "error", message: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.from("testimonials").delete().eq("id", id.data);
  if (error) return dbFail(error.code);
  refreshTestimonials();
  return { status: "success", message: "Testimonial deleted." };
}

// ---------------------------------------------------------------- learning paths

const pathSchema = z.object({
  title: z.string().trim().min(3, "Enter a title").max(100),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes").max(80),
  summary: z.string().trim().min(10, "Add a one-line summary").max(240),
  description: z.string().trim().max(4000),
  durationLabel: z.string().trim().max(60),
  categoryId: z.union([z.literal(""), z.uuid()]),
  sortOrder: z.coerce.number().int().min(-1000).max(1000),
});

function refreshPaths(slug?: string) {
  revalidatePath("/admin/learning-paths");
  updateTag(MARKETING_TAGS.paths);
  if (slug) revalidatePath(`/learning-paths/${slug}`);
}

export async function saveLearningPathAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = pathSchema.safeParse({ title: s(fd, "title"), slug: s(fd, "slug"), summary: s(fd, "summary"), description: s(fd, "description"), durationLabel: s(fd, "durationLabel"), categoryId: s(fd, "categoryId"), sortOrder: s(fd, "sortOrder") || 0 });
  if (!p.success) return invalid(p.error);
  const id = s(fd, "pathId");
  if (id && !z.uuid().safeParse(id).success) return { status: "error", message: "Invalid request." };
  const row = {
    title: p.data.title, slug: p.data.slug, summary: p.data.summary, description: p.data.description,
    duration_label: p.data.durationLabel || null, category_id: p.data.categoryId || null, sort_order: p.data.sortOrder,
    skills: lines(s(fd, "skills")), projects: lines(s(fd, "projects")), careers: lines(s(fd, "careers")),
    is_published: fd.get("isPublished") === "on",
  };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("learning_paths").update(row).eq("id", id) : await supabase.from("learning_paths").insert(row);
  if (error) return dbFail(error.code);
  refreshPaths(p.data.slug);
  return { status: "success", message: id ? "Learning path saved." : "Learning path created." };
}

export async function deleteLearningPathAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const id = z.uuid().safeParse(s(fd, "pathId"));
  if (!id.success) return { status: "error", message: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.from("learning_paths").delete().eq("id", id.data);
  if (error) return dbFail(error.code);
  refreshPaths();
  return { status: "success", message: "Learning path deleted." };
}

const linkSchema = z.object({ pathId: z.uuid(), courseId: z.uuid(), stage: z.enum(["beginner", "intermediate", "professional"]) });

export async function addPathCourseAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = linkSchema.safeParse({ pathId: s(fd, "pathId"), courseId: s(fd, "courseId"), stage: s(fd, "stage") });
  if (!p.success) return { status: "error", message: "Choose a course and a stage." };
  const supabase = await createClient();
  const { error } = await supabase.from("learning_path_courses").upsert({ path_id: p.data.pathId, course_id: p.data.courseId, stage: p.data.stage }, { onConflict: "path_id,course_id" });
  if (error) return dbFail(error.code);
  refreshPaths();
  return { status: "success", message: "Course added to the path." };
}

export async function removePathCourseAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await admin())) return NOT_ADMIN;
  const p = z.object({ pathId: z.uuid(), courseId: z.uuid() }).safeParse({ pathId: s(fd, "pathId"), courseId: s(fd, "courseId") });
  if (!p.success) return { status: "error", message: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.from("learning_path_courses").delete().eq("path_id", p.data.pathId).eq("course_id", p.data.courseId);
  if (error) return dbFail(error.code);
  refreshPaths();
  return { status: "success", message: "Course removed from the path." };
}
