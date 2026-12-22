import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { COURSE_TAGS, type CatalogCourse } from "@/features/courses/queries";

export const MARKETING_TAGS = {
  paths: "learning-paths",
  testimonials: "testimonials",
  instructors: "instructors",
  live: "public-live-classes",
} as const;

const CARD_COLUMNS =
  "id, slug, title, short_description, level, format, thumbnail_path, duration_minutes, category_slug, category_name, price_minor, sale_price_minor, currency, lesson_count, module_count, rating_avg, rating_count";

async function withInstructors<T extends { id: string }>(rows: T[]): Promise<(T & { instructors: string[] })[]> {
  if (!rows.length) return [];
  const { data } = await createPublicClient().rpc("get_course_instructors", { _course_ids: rows.map((r) => r.id) });
  const by = new Map<string, string[]>();
  for (const r of data ?? []) if (r.full_name) by.set(r.course_id, [...(by.get(r.course_id) ?? []), r.full_name]);
  return rows.map((r) => ({ ...r, instructors: by.get(r.id) ?? [] }));
}

/** Live counts straight from the database. */
export async function getPlatformCounts() {
  "use cache";
  cacheLife("minutes");
  cacheTag(COURSE_TAGS.catalog);
  const { data } = await createPublicClient().rpc("get_platform_counts");
  return data?.[0] ?? { courses: 0, instructors: 0, learners: 0, learning_hours: 0 };
}

/** Number of published courses per category slug. */
export async function getCategoryCourseCounts(): Promise<Record<string, number>> {
  "use cache";
  cacheLife("minutes");
  cacheTag(COURSE_TAGS.catalog);
  const { data } = await createPublicClient().from("course_catalog").select("category_slug");
  const counts: Record<string, number> = {};
  for (const r of data ?? []) counts[r.category_slug] = (counts[r.category_slug] ?? 0) + 1;
  return counts;
}

/** Most recent published courses for the home page (filtered client-side). */
export async function getFeaturedCourses(limit = 12): Promise<CatalogCourse[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(COURSE_TAGS.catalog);
  const { data, error } = await createPublicClient()
    .from("course_catalog")
    .select(CARD_COLUMNS)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Failed to load courses: ${error.message}`);
  return withInstructors(data ?? []);
}

export async function getCoursesByIds(ids: string[]): Promise<CatalogCourse[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(COURSE_TAGS.catalog);
  if (!ids.length) return [];
  const { data } = await createPublicClient().from("course_catalog").select(CARD_COLUMNS).in("id", ids);
  return withInstructors(data ?? []);
}

export async function getCoursesByCategory(categoryId: string, limit = 6): Promise<CatalogCourse[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(COURSE_TAGS.catalog);
  const { data } = await createPublicClient().from("course_catalog").select(CARD_COLUMNS).eq("category_id", categoryId).order("published_at", { ascending: false }).limit(limit);
  return withInstructors(data ?? []);
}

export type PublicClass = { id: string; title: string; course_title: string; course_slug: string; instructor_name: string; starts_at: string; ends_at: string; meeting_provider: string };

export async function getPublicUpcomingClasses(limit = 4): Promise<PublicClass[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(MARKETING_TAGS.live);
  const { data } = await createPublicClient().rpc("get_public_upcoming_classes", { _limit: limit });
  return data ?? [];
}

export type PublicInstructor = { id: string; full_name: string; avatar_path: string | null; headline: string; bio: string; expertise: string[]; years_experience: number | null; course_count: number };

export async function getPublicInstructors(): Promise<PublicInstructor[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(MARKETING_TAGS.instructors, COURSE_TAGS.catalog);
  const { data } = await createPublicClient().rpc("get_public_instructors", {});
  return (data ?? []).filter((i) => i.full_name);
}

export async function getPublicInstructor(id: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(MARKETING_TAGS.instructors, COURSE_TAGS.catalog);
  const db = createPublicClient();
  const [{ data: rows }, { data: ids }] = await Promise.all([
    db.rpc("get_public_instructors", { _id: id }),
    db.rpc("get_instructor_course_ids", { _instructor_id: id }),
  ]);
  const instructor = rows?.[0];
  if (!instructor) return null;
  const courses = await getCoursesByIds((ids ?? []) as string[]);
  return { instructor, courses };
}

export type Testimonial = { id: string; name: string; role: string; course_title: string; quote: string; rating: number | null; outcome: string };

export async function getTestimonials(): Promise<Testimonial[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(MARKETING_TAGS.testimonials);
  const { data } = await createPublicClient()
    .from("testimonials")
    .select("id, name, role, course_title, quote, rating, outcome")
    .order("sort_order")
    .order("created_at");
  return data ?? [];
}

export type LearningPath = {
  id: string; slug: string; title: string; summary: string; description: string; skills: string[]; projects: string[];
  careers: string[]; duration_label: string | null; category_id: string | null;
};

export async function getLearningPaths(): Promise<LearningPath[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(MARKETING_TAGS.paths);
  const { data } = await createPublicClient()
    .from("learning_paths")
    .select("id, slug, title, summary, description, skills, projects, careers, duration_label, category_id")
    .order("sort_order")
    .order("title");
  return data ?? [];
}

const STAGE_ORDER = { beginner: 0, intermediate: 1, professional: 2 } as const;

/** A path with its courses: linked ones first, otherwise the category's courses. */
export async function getLearningPath(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(MARKETING_TAGS.paths, COURSE_TAGS.catalog);
  const db = createPublicClient();
  const { data: path } = await db
    .from("learning_paths")
    .select("id, slug, title, summary, description, skills, projects, careers, duration_label, category_id")
    .eq("slug", slug)
    .maybeSingle();
  if (!path) return null;
  const { data: links } = await db.from("learning_path_courses").select("course_id, stage, sort_order").eq("path_id", path.id);
  let courses: CatalogCourse[];
  let linked = false;
  if (links && links.length) {
    linked = true;
    const byId = await getCoursesByIds(links.map((l) => l.course_id));
    const meta = new Map(links.map((l) => [l.course_id, l]));
    courses = byId.sort((a, b) => {
      const ma = meta.get(a.id)!, mb = meta.get(b.id)!;
      return STAGE_ORDER[ma.stage] - STAGE_ORDER[mb.stage] || ma.sort_order - mb.sort_order;
    });
  } else {
    courses = path.category_id ? await getCoursesByCategory(path.category_id, 9) : [];
    courses.sort((a, b) => STAGE_ORDER[a.level] - STAGE_ORDER[b.level]);
  }
  return { path, courses, linked };
}
