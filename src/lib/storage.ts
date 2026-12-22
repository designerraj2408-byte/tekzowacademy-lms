import { publicEnv } from "@/lib/env";

/** Public URL for an object in a PUBLIC bucket (e.g. course-thumbnails). */
export function publicStorageUrl(bucket: "course-thumbnails" | "avatars", path: string | null | undefined) {
  if (!path) return null;
  // Site-bundled images (e.g. "/brand/courses/course-1.png") are served as-is.
  if (/^\/brand\/[\w./-]+$/.test(path) && !path.includes("..")) return path;
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${publicEnv().NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${encoded}`;
}
