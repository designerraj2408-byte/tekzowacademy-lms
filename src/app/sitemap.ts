import type { MetadataRoute } from "next";
import { getPublishedCourseSlugs } from "@/features/courses/queries";
import { resolveSiteUrl } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = resolveSiteUrl() ?? "http://localhost:3000";
  const courses = await getPublishedCourseSlugs();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/courses`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/pricing`, changeFrequency: "monthly", priority: 0.5 },
    ...courses.map((c) => ({
      url: `${base}/courses/${c.slug}`,
      lastModified: c.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
