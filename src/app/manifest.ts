import type { MetadataRoute } from "next";

/** Web app manifest: lets learners install Tekzow Academy on phone or desktop. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Tekzow Academy",
    short_name: "Tekzow",
    description: "Structured courses, hands-on projects and mentor support, all in one place.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#F4F8FC",
    theme_color: "#111E46",
    categories: ["education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "My courses", url: "/student/courses", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Browse courses", url: "/courses", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
