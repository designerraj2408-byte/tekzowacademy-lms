import { z } from "zod";

/** Shape of lessons.content_json per lesson type. Unknown/invalid → empty. */
const articleSchema = z.object({ body: z.string().max(100_000).default("") });
const embedSchema = z.object({ url: z.url().refine((u) => u.startsWith("https://"), "https only").optional() });
const videoSchema = z.object({ summary: z.string().max(20_000).optional() });

export type LessonContent =
  | { kind: "article"; body: string }
  | { kind: "embed"; url: string | null }
  | { kind: "video"; summary: string | null }
  | { kind: "other" };

export function parseLessonContent(type: string, json: unknown): LessonContent {
  switch (type) {
    case "article": {
      const r = articleSchema.safeParse(json);
      return { kind: "article", body: r.success ? r.data.body : "" };
    }
    case "embed": {
      const r = embedSchema.safeParse(json);
      return { kind: "embed", url: r.success ? (r.data.url ?? null) : null };
    }
    case "video": {
      const r = videoSchema.safeParse(json);
      return { kind: "video", summary: r.success ? (r.data.summary ?? null) : null };
    }
    default:
      return { kind: "other" };
  }
}

/** Split plain text into paragraphs for safe rendering (no HTML). */
export function toParagraphs(text: string): string[] {
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
