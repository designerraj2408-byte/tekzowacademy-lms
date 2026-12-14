import type { MetadataRoute } from "next";
import { resolveSiteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const base = resolveSiteUrl() ?? "http://localhost:3000";
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/student/", "/teacher/", "/admin/", "/checkout/", "/dashboard", "/auth/", "/reset-password"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
