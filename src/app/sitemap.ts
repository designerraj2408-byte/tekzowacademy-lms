import type { MetadataRoute } from "next";
import { getPublishedCourseSlugs } from "@/features/courses/queries";
import { getLearningPaths, getPublicInstructors } from "@/features/marketing/queries";
import { resolveSiteUrl } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = resolveSiteUrl() ?? "http://localhost:3000";
  const [courses, paths, instructors] = await Promise.all([getPublishedCourseSlugs(), getLearningPaths(), getPublicInstructors()]);
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/courses`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/pricing`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/learning-paths`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/live-classes`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/instructors`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/career-support`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/help`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/verify`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/refund-policy`, changeFrequency: "yearly", priority: 0.2 },
    ...courses.map((c) => ({
      url: `${base}/courses/${c.slug}`,
      lastModified: c.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...paths.map((p) => ({ url: `${base}/learning-paths/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...instructors.map((i) => ({ url: `${base}/instructors/${i.id}`, changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
