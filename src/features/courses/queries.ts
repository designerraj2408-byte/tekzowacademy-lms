import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { createPublicClient } from "@/lib/supabase/public";
import type { CatalogQuery } from "./catalog-params";
import { CATALOG_PAGE_SIZE, PRICE_RANGES } from "./constants";

/** Cache tags; admin/teacher mutations call revalidateTag(tag, "max"). */
export const COURSE_TAGS = {
  catalog: "courses",
  categories: "categories",
  course: (slug: string) => `course:${slug}`,
} as const;

const CATALOG_COLUMNS =
  "id, slug, title, short_description, level, format, thumbnail_path, duration_minutes, category_slug, category_name, price_minor, sale_price_minor, currency, lesson_count, module_count, rating_avg, rating_count";

export type CatalogCourse = {
  id: string;
  slug: string;
  title: string;
  short_description: string;
  level: "beginner" | "intermediate" | "professional";
  format: "self_paced" | "live" | "hybrid";
  thumbnail_path: string | null;
  duration_minutes: number | null;
  category_slug: string;
  category_name: string;
  price_minor: number | null;
  sale_price_minor: number | null;
  currency: string | null;
  lesson_count: number;
  module_count: number;
  rating_avg: number | null;
  rating_count: number;
  instructors: string[];
};

async function attachInstructors<T extends { id: string }>(rows: T[]): Promise<(T & { instructors: string[] })[]> {
  if (rows.length === 0) return [];
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("get_course_instructors", { _course_ids: rows.map((r) => r.id) });
  if (error) throw new Error(`Failed to load instructors: ${error.message}`);
  const byCourse = new Map<string, string[]>();
  for (const row of data ?? []) {
    if (!row.full_name) continue;
    byCourse.set(row.course_id, [...(byCourse.get(row.course_id) ?? []), row.full_name]);
  }
  return rows.map((r) => ({ ...r, instructors: byCourse.get(r.id) ?? [] }));
}

export async function getActiveCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag(COURSE_TAGS.categories);

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, description, image_path")
    .eq("is_active", true)
    .order("sort_order")
    .order("name");
  if (error) throw new Error(`Failed to load categories: ${error.message}`);
  return data ?? [];
}

export async function getLatestCourses(limit = 6): Promise<CatalogCourse[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(COURSE_TAGS.catalog);

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("course_catalog")
    .select(CATALOG_COLUMNS)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Failed to load courses: ${error.message}`);
  return attachInstructors((data ?? []) as Omit<CatalogCourse, "instructors">[]);
}

export type CatalogResult = { courses: CatalogCourse[]; total: number; pageCount: number };

export async function searchCatalog(query: CatalogQuery): Promise<CatalogResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag(COURSE_TAGS.catalog);

  const supabase = createPublicClient();
  const from = (query.page - 1) * CATALOG_PAGE_SIZE;
  let builder = supabase.from("course_catalog").select(CATALOG_COLUMNS, { count: "exact" });

  if (query.q) {
    // q is sanitized (no quotes/commas/parens), so it is safe inside the or() filter.
    const q = query.q.replace(/"/g, "");
    builder = builder.or(`title.ilike."%${q}%",short_description.ilike."%${q}%",search.wfts(english)."${q}"`);
  }
  if (query.category) builder = builder.eq("category_slug", query.category);
  if (query.level) builder = builder.eq("level", query.level);
  if (query.format) builder = builder.eq("format", query.format);
  if (query.price) {
    const range = PRICE_RANGES[query.price];
    builder = builder.gte("effective_price_minor", range.min);
    if (range.max !== null) builder = builder.lte("effective_price_minor", range.max);
  }

  switch (query.sort) {
    case "title":
      builder = builder.order("title");
      break;
    case "price-asc":
      builder = builder.order("effective_price_minor", { ascending: true, nullsFirst: false });
      break;
    case "price-desc":
      builder = builder.order("effective_price_minor", { ascending: false, nullsFirst: false });
      break;
    default:
      builder = builder.order("published_at", { ascending: false });
  }
  builder = builder.order("id").range(from, from + CATALOG_PAGE_SIZE - 1);

  const { data, error, count } = await builder;
  // Out-of-range page → PostgREST 416; treat as empty.
  if (error && error.code !== "PGRST103") throw new Error(`Catalogue query failed: ${error.message}`);
  const total = count ?? 0;
  return {
    courses: await attachInstructors((data ?? []) as Omit<CatalogCourse, "instructors">[]),
    total,
    pageCount: Math.max(1, Math.ceil(total / CATALOG_PAGE_SIZE)),
  };
}

const faqSchema = z
  .array(z.object({ question: z.string().min(1).max(300), answer: z.string().min(1).max(3000) }))
  .catch([]);

export async function getCourseBySlug(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(COURSE_TAGS.catalog, COURSE_TAGS.course(slug));

  const supabase = createPublicClient();
  const { data: course, error } = await supabase
    .from("courses")
    .select(
      "id, slug, title, short_description, description, outcomes, prerequisites, skills, faq, level, format, language, thumbnail_path, duration_minutes, published_at, updated_at, categories!inner(name, slug)",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Failed to load course: ${error.message}`);
  if (!course) return null;

  const [pricing, sections, instructors] = await Promise.all([
    supabase
      .from("course_pricing")
      .select("id, price_minor, sale_price_minor, currency, access_type, validity_days")
      .eq("course_id", course.id)
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("course_sections")
      .select("id, title, description, sort_order, lessons(id, title, lesson_type, duration_seconds, is_preview, sort_order)")
      .eq("course_id", course.id)
      .order("sort_order")
      .order("sort_order", { referencedTable: "lessons" }),
    supabase.rpc("get_course_instructors", { _course_ids: [course.id] }),
  ]);
  if (pricing.error) throw new Error(`Failed to load pricing: ${pricing.error.message}`);
  if (sections.error) throw new Error(`Failed to load syllabus: ${sections.error.message}`);
  if (instructors.error) throw new Error(`Failed to load instructors: ${instructors.error.message}`);

  return {
    ...course,
    category: course.categories,
    faq: faqSchema.parse(course.faq),
    pricing: pricing.data,
    sections: sections.data ?? [],
    instructors: (instructors.data ?? []).map((i) => ({ name: i.full_name, avatarPath: i.avatar_path })),
  };
}

export type CourseDetail = NonNullable<Awaited<ReturnType<typeof getCourseBySlug>>>;

export async function getPublishedCourseSlugs() {
  "use cache";
  cacheLife("hours");
  cacheTag(COURSE_TAGS.catalog);

  const supabase = createPublicClient();
  const { data, error } = await supabase.from("courses").select("slug, updated_at").eq("visibility", "public");
  if (error) throw new Error(`Failed to load course slugs: ${error.message}`);
  return data ?? [];
}

/** Authoritative course + active price for checkout. Prices always come from the DB. */
export async function getCheckoutCourse(courseId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(COURSE_TAGS.catalog);

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("course_catalog")
    .select("id, slug, title, thumbnail_path, category_name, pricing_id, price_minor, sale_price_minor, effective_price_minor, currency")
    .eq("id", courseId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load course: ${error.message}`);
  return data;
}
