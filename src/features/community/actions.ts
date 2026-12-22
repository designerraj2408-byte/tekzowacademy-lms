"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/features/teaching/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/* Discussions and course ratings. RLS decides who may read/post. */

async function active() {
  const u = await getCurrentUser();
  return u && u.status === "active" ? u : null;
}

export type Comment = { id: string; parentId: string | null; body: string; authorId: string; authorName: string; isInstructor: boolean; createdAt: string };

export async function loadCommentsAction(lessonId: string): Promise<{ ok: true; comments: Comment[]; me: string } | { ok: false; error: string }> {
  if (!z.uuid().safeParse(lessonId).success) return { ok: false, error: "Invalid lesson." };
  const user = await active();
  if (!user) return { ok: false, error: "Please log in again." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_lesson_comments", { _lesson_id: lessonId });
  if (error) return { ok: false, error: "Couldn't load the discussion." };
  return {
    ok: true,
    me: user.id,
    comments: (data ?? []).map((c) => ({
      id: c.id, parentId: c.parent_id, body: c.body, authorId: c.author_id, authorName: c.author_name, isInstructor: c.is_instructor, createdAt: c.created_at,
    })),
  };
}

const postSchema = z.object({ lessonId: z.uuid(), parentId: z.uuid().nullable(), body: z.string().trim().min(1, "Write something first").max(4000) });

export async function postCommentAction(input: z.input<typeof postSchema>): Promise<{ ok: true } | { ok: false; error: string }> {
  const p = postSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Invalid comment." };
  if (!(await active())) return { ok: false, error: "Please log in again." };
  const supabase = await createClient();
  const { error } = await supabase.from("lesson_comments").insert({ lesson_id: p.data.lessonId, parent_id: p.data.parentId, body: p.data.body });
  if (error) return { ok: false, error: "Couldn't post. Only enrolled students and instructors can join the discussion." };
  return { ok: true };
}

export async function deleteCommentAction(commentId: string): Promise<{ ok: boolean }> {
  if (!z.uuid().safeParse(commentId).success || !(await active())) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("lesson_comments").delete().eq("id", commentId);
  return { ok: !error };
}

// ------------------------------------------------------------------ ratings

export async function rateCourseAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const p = z
    .object({ courseId: z.uuid(), slug: z.string().max(120), rating: z.coerce.number().int().min(1).max(5), body: z.string().trim().max(2000) })
    .safeParse({ courseId: fd.get("courseId"), slug: fd.get("slug"), rating: fd.get("rating"), body: fd.get("body") ?? "" });
  if (!p.success) return { status: "error", message: "Pick a star rating from 1 to 5." };
  const user = await active();
  if (!user) return { status: "error", message: "Please log in again." };
  const supabase = await createClient();
  const { data: existing } = await supabase.from("course_ratings").select("id").eq("course_id", p.data.courseId).eq("student_id", user.id).maybeSingle();
  const { error } = existing
    ? await supabase.from("course_ratings").update({ rating: p.data.rating, body: p.data.body }).eq("id", existing.id)
    : await supabase.from("course_ratings").insert({ course_id: p.data.courseId, rating: p.data.rating, body: p.data.body });
  if (error) return { status: "error", message: "Only enrolled students can rate this course." };
  revalidatePath(`/courses/${p.data.slug}`);
  return { status: "success", message: "Thanks for your review!" };
}

export async function setRatingHiddenAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const p = z.object({ id: z.uuid(), hidden: z.enum(["1", "0"]) }).safeParse({ id: fd.get("ratingId"), hidden: fd.get("hidden") });
  if (!p.success) return { status: "error", message: "Invalid request." };
  if (!(await active())) return { status: "error", message: "Please log in again." };
  const supabase = await createClient();
  const { error } = await supabase.from("course_ratings").update({ is_hidden: p.data.hidden === "1" }).eq("id", p.data.id);
  if (error) return { status: "error", message: "Only admins can moderate reviews." };
  revalidatePath("/admin/ratings");
  return { status: "success", message: p.data.hidden === "1" ? "Review hidden." : "Review visible." };
}
