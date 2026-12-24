import { categoryArt } from "@/features/courses/components/course-card";

export function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}

const PROVIDER: Record<string, string> = { zoom: "Zoom", google_meet: "Google Meet", teams: "Microsoft Teams", other: "Online" };
export const providerLabel = (p: string) => PROVIDER[p] ?? "Online";

/** Category artwork that matches a learning path's title. */
export const pathArt = (title: string) => categoryArt(title);
