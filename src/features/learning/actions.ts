"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { log } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type ActionResult = { ok: true } | { ok: false; error: string };

const uuid = z.uuid();

async function requireStudent() {
  const user = await getCurrentUser();
  if (!user || user.status !== "active") return null;
  return user;
}

/* ------------------------------------------------------------------------ */
/* Progress (spec 10: update-progress)                                       */
/* ------------------------------------------------------------------------ */

const progressSchema = z.object({
  lessonId: uuid,
  positionSeconds: z.number().int().min(0).max(86_400),
  completed: z.boolean().optional(),
});

/**
 * Upserts the caller's progress. RLS re-checks ownership and entitlement on
 * every write, so a forged lessonId is rejected by the database. A completed
 * lesson stays completed when later position updates arrive.
 */
export async function updateProgressAction(input: z.input<typeof progressSchema>): Promise<ActionResult> {
  const parsed = progressSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid progress update." };
  const user = await requireStudent();
  if (!user) return { ok: false, error: "Please log in again." };

  const { lessonId, positionSeconds, completed } = parsed.data;
  const supabase = await createClient();
  const { data: existing, error: readErr } = await supabase
    .from("lesson_progress")
    .select("id, status")
    .eq("lesson_id", lessonId)
    .maybeSingle();
  if (readErr) return { ok: false, error: "Couldn't save progress." };

  const markCompleted = completed === true || existing?.status === "completed";
  const values = {
    last_position_seconds: positionSeconds,
    status: markCompleted ? ("completed" as const) : ("in_progress" as const),
    completed_at: markCompleted ? new Date().toISOString() : null,
  };

  if (existing) {
    const update =
      existing.status === "completed"
        ? { last_position_seconds: positionSeconds } // keep original completed_at
        : values;
    const { error } = await supabase.from("lesson_progress").update(update).eq("id", existing.id);
    if (error) return { ok: false, error: "Couldn't save progress." };
  } else {
    const { error } = await supabase.from("lesson_progress").insert({ lesson_id: lessonId, ...values });
    if (error) return { ok: false, error: "Couldn't save progress." };
  }
  return { ok: true };
}

const completionSchema = z.object({ lessonId: uuid, courseId: uuid, completed: z.boolean() });

export async function setLessonCompletedAction(input: z.input<typeof completionSchema>): Promise<ActionResult> {
  const parsed = completionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const user = await requireStudent();
  if (!user) return { ok: false, error: "Please log in again." };

  const { lessonId, courseId, completed } = parsed.data;
  const supabase = await createClient();
  const { data: existing } = await supabase.from("lesson_progress").select("id").eq("lesson_id", lessonId).maybeSingle();
  const values = {
    status: completed ? ("completed" as const) : ("in_progress" as const),
    completed_at: completed ? new Date().toISOString() : null,
  };
  const { error } = existing
    ? await supabase.from("lesson_progress").update(values).eq("id", existing.id)
    : await supabase.from("lesson_progress").insert({ lesson_id: lessonId, ...values });
  if (error) return { ok: false, error: "Couldn't update the lesson." };

  revalidatePath(`/student/learn/${courseId}`, "layout");
  revalidatePath("/student/dashboard");
  return { ok: true };
}

/* ------------------------------------------------------------------------ */
/* Notes & bookmarks                                                         */
/* ------------------------------------------------------------------------ */

const noteSchema = z.object({ lessonId: uuid, body: z.string().max(20_000) });

export async function saveNoteAction(input: z.input<typeof noteSchema>): Promise<ActionResult & { savedAt?: string }> {
  const parsed = noteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Notes can be up to 20,000 characters." };
  const user = await requireStudent();
  if (!user) return { ok: false, error: "Please log in again." };

  const supabase = await createClient();
  const { lessonId, body } = parsed.data;
  const { data: existing } = await supabase.from("student_notes").select("id").eq("lesson_id", lessonId).maybeSingle();
  const { data, error } = existing
    ? await supabase.from("student_notes").update({ note_body: body }).eq("id", existing.id).select("updated_at").single()
    : await supabase.from("student_notes").insert({ lesson_id: lessonId, note_body: body }).select("updated_at").single();
  if (error) return { ok: false, error: "Couldn't save your note." };
  return { ok: true, savedAt: data.updated_at };
}

const bookmarkSchema = z.object({ lessonId: uuid, bookmarked: z.boolean() });

export async function setBookmarkAction(input: z.input<typeof bookmarkSchema>): Promise<ActionResult> {
  const parsed = bookmarkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const user = await requireStudent();
  if (!user) return { ok: false, error: "Please log in again." };

  const supabase = await createClient();
  const { lessonId, bookmarked } = parsed.data;
  const { error } = bookmarked
    ? await supabase.from("bookmarks").upsert({ lesson_id: lessonId }, { onConflict: "student_id,lesson_id", ignoreDuplicates: true })
    : await supabase.from("bookmarks").delete().eq("lesson_id", lessonId);
  if (error) return { ok: false, error: "Couldn't update the bookmark." };
  revalidatePath("/student/bookmarks");
  return { ok: true };
}

/* ------------------------------------------------------------------------ */
/* Resources: short-lived signed URL after an entitlement check              */
/* ------------------------------------------------------------------------ */

export async function getResourceUrlAction(resourceId: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!uuid.safeParse(resourceId).success) return { ok: false, error: "Invalid resource." };
  const user = await requireStudent();
  if (!user) return { ok: false, error: "Please log in again." };

  // RLS only returns resources of lessons the caller may access.
  const supabase = await createClient();
  const { data: resource } = await supabase
    .from("lesson_resources")
    .select("id, lesson_id, storage_path, external_url, is_downloadable, title")
    .eq("id", resourceId)
    .maybeSingle();
  if (!resource) return { ok: false, error: "You don't have access to this resource." };
  if (resource.external_url) return { ok: true, url: resource.external_url };
  if (!resource.storage_path) return { ok: false, error: "This resource has no file." };

  const { data: allowed } = await supabase.rpc("can_access_lesson", { _lesson_id: resource.lesson_id });
  if (!allowed) return { ok: false, error: "You don't have access to this resource." };

  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from("course-resources")
    .createSignedUrl(resource.storage_path, 120, resource.is_downloadable ? { download: resource.title } : undefined);
  if (error || !data) return { ok: false, error: "Couldn't open the file. Please try again." };
  return { ok: true, url: data.signedUrl };
}

/* ------------------------------------------------------------------------ */
/* Free enrolment (paid enrolment arrives with payments in Phase 5)          */
/* ------------------------------------------------------------------------ */

export async function enrollFreeAction(formData: FormData) {
  const courseId = formData.get("courseId");
  if (typeof courseId !== "string" || !uuid.safeParse(courseId).success) redirect("/courses");

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/courses`)}`);
  if (user.status !== "active") redirect("/dashboard");

  // Authoritative price from the database, never from the client.
  const supabase = await createClient();
  const { data: course } = await supabase
    .from("course_catalog")
    .select("id, slug, effective_price_minor, pricing_id")
    .eq("id", courseId)
    .maybeSingle();
  if (!course || course.pricing_id === null || course.effective_price_minor !== 0) {
    redirect(course ? `/courses/${course.slug}` : "/courses");
  }

  const { data: already } = await supabase.rpc("has_active_enrollment", { _course_id: courseId });
  if (!already) {
    const { data: pricing } = await supabase
      .from("course_pricing")
      .select("access_type, validity_days")
      .eq("id", course.pricing_id)
      .single();
    const expiresAt =
      pricing?.access_type === "fixed_validity" && pricing.validity_days
        ? new Date(Date.now() + pricing.validity_days * 86_400_000).toISOString()
        : null;

    const admin = createAdminClient();
    const { error } = await admin
      .from("enrollments")
      .insert({ student_id: user.id, course_id: courseId, source: "free", expires_at: expiresAt });
    // 23505 = an active enrolment already exists (double submit) – fine.
    if (error && error.code !== "23505") {
      log.error("learning.free_enrol_failed", { code: error.code });
      redirect(`/courses/${course.slug}?enrol=failed`);
    }
  }
  redirect(`/student/learn/${courseId}`);
}
