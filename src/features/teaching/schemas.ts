import { z } from "zod";
import { parseYouTubeId } from "@/features/learning/video";

/* ------------------------------------------------------------------ */
/* Small parsers shared by forms (pure, unit-tested)                   */
/* ------------------------------------------------------------------ */

/** One item per non-empty line, trimmed, de-duplicated, capped. */
export function linesToList(text: string, maxItems = 20, maxLen = 300): string[] {
  const seen = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/^[-*•]\s*/, "").slice(0, maxLen);
    if (line) seen.add(line);
    if (seen.size >= maxItems) break;
  }
  return [...seen];
}

/** "1,499.50" or "₹ 999" → paise. null for blank; NaN for invalid. */
export function rupeesToMinor(input: string): number | null {
  const cleaned = input.replace(/[₹,\s]/g, "");
  if (cleaned === "") return null;
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(cleaned)) return Number.NaN;
  const [whole, frac = ""] = cleaned.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function minorToRupeesInput(minor: number | null | undefined): string {
  if (minor === null || minor === undefined) return "";
  return minor % 100 === 0 ? String(minor / 100) : (minor / 100).toFixed(2);
}

/** Offset (ms) of `timeZone` from UTC at the given instant. */
function zoneOffsetMs(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(instant));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - instant;
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** "2026-12-20T18:30" wall time in `timeZone` → UTC ISO string (null if invalid). */
export function zonedLocalToUtcIso(local: string, timeZone: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m || !isValidTimeZone(timeZone)) return null;
  const [, y, mo, d, h, mi] = m.map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let utc = guess - zoneOffsetMs(guess, timeZone);
  // Second pass settles DST boundaries.
  utc = guess - zoneOffsetMs(utc, timeZone);
  return new Date(utc).toISOString();
}

/** UTC ISO → "YYYY-MM-DDTHH:mm" wall time in `timeZone` (for datetime-local inputs). */
export function utcIsoToZonedLocal(iso: string, timeZone: string): string {
  const t = new Date(iso).getTime();
  const local = new Date(t + zoneOffsetMs(t, timeZone));
  return local.toISOString().slice(0, 16);
}

export const TIMEZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Australia/Sydney",
  "UTC",
] as const;

/* ------------------------------------------------------------------ */
/* Form schemas (server-side validation)                               */
/* ------------------------------------------------------------------ */

const uuid = z.uuid();
const bool = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const newCourseSchema = z.object({
  title: z.string().trim().min(3, "At least 3 characters").max(160),
  categoryId: uuid,
});

export const courseDetailsSchema = z.object({
  courseId: uuid,
  title: z.string().trim().min(3, "At least 3 characters").max(160),
  categoryId: uuid,
  level: z.enum(["beginner", "intermediate", "professional"]),
  format: z.enum(["self_paced", "live", "hybrid"]),
  language: z.string().trim().min(2).max(40),
  shortDescription: z.string().trim().max(300, "Keep it under 300 characters"),
  description: z.string().trim().max(20_000),
  outcomes: z.string().max(10_000).transform((t) => linesToList(t)),
  prerequisites: z.string().max(10_000).transform((t) => linesToList(t)),
  durationMinutes: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .pipe(z.number().int().min(0).max(100_000).nullable()),
  visibility: z.enum(["public", "unlisted", "private"]),
});

export const sectionSchema = z.object({
  courseId: uuid,
  title: z.string().trim().min(1, "Enter a title").max(160),
});

export const lessonCreateSchema = z.object({
  courseId: uuid,
  sectionId: uuid,
  title: z.string().trim().min(1, "Enter a title").max(160),
  lessonType: z.enum(["video", "article", "embed", "resource"]),
});

export const lessonUpdateSchema = z
  .object({
    courseId: uuid,
    lessonId: uuid,
    title: z.string().trim().min(1, "Enter a title").max(160),
    lessonType: z.enum(["video", "article", "embed", "resource"]),
    videoUrl: z.string().trim().max(500).optional().default(""),
    summary: z.string().max(20_000).optional().default(""),
    body: z.string().max(100_000).optional().default(""),
    embedUrl: z.string().trim().max(1000).optional().default(""),
    durationMinutes: z
      .string()
      .trim()
      .optional()
      .default("")
      .transform((v) => (v === "" ? null : Number(v)))
      .pipe(z.number().min(0).max(1440).nullable()),
    isPreview: bool,
    isRequired: bool,
    published: bool,
  })
  .transform((v, ctx) => {
    let content: Record<string, string> = {};
    let videoId: string | null = null;
    if (v.lessonType === "video") {
      videoId = v.videoUrl ? parseYouTubeId(v.videoUrl) : null;
      if (v.videoUrl && !videoId) {
        ctx.addIssue({ code: "custom", path: ["videoUrl"], message: "Paste a YouTube link or video ID" });
        return z.NEVER;
      }
      if (v.published && !videoId) {
        ctx.addIssue({ code: "custom", path: ["videoUrl"], message: "A published video lesson needs a video" });
        return z.NEVER;
      }
      content = v.summary.trim() ? { summary: v.summary.trim() } : {};
    } else if (v.lessonType === "article") {
      content = { body: v.body };
    } else if (v.lessonType === "embed") {
      if (v.embedUrl && !/^https:\/\/[^\s]+$/.test(v.embedUrl)) {
        ctx.addIssue({ code: "custom", path: ["embedUrl"], message: "Use a full https:// link" });
        return z.NEVER;
      }
      content = v.embedUrl ? { url: v.embedUrl } : {};
    } else {
      content = v.summary.trim() ? { summary: v.summary.trim() } : {};
    }
    return {
      ...v,
      content,
      videoProvider: videoId ? "youtube" : null,
      videoId,
      durationSeconds: v.durationMinutes === null ? null : Math.round(v.durationMinutes * 60),
    };
  });

export const resourceLinkSchema = z.object({
  courseId: uuid,
  lessonId: uuid,
  title: z.string().trim().min(1, "Enter a title").max(160),
  url: z.string().trim().regex(/^https:\/\/\S+$/, "Use a full https:// link").max(1000),
});

export const pricingSchema = z
  .object({
    courseId: uuid,
    price: z.string().transform((s) => rupeesToMinor(s)),
    salePrice: z.string().optional().default("").transform((s) => rupeesToMinor(s)),
    accessType: z.enum(["lifetime", "fixed_validity"]),
    validityDays: z
      .string()
      .optional()
      .default("")
      .transform((v) => (v.trim() === "" ? null : Number(v))),
  })
  .superRefine((v, ctx) => {
    if (v.price === null || Number.isNaN(v.price)) ctx.addIssue({ code: "custom", path: ["price"], message: "Enter a price (0 for free)" });
    if (v.salePrice !== null && (Number.isNaN(v.salePrice) || (v.price !== null && v.salePrice > v.price)))
      ctx.addIssue({ code: "custom", path: ["salePrice"], message: "Sale price must be a number no higher than the price" });
    if (v.accessType === "fixed_validity" && (!v.validityDays || !Number.isInteger(v.validityDays) || v.validityDays < 1 || v.validityDays > 3650))
      ctx.addIssue({ code: "custom", path: ["validityDays"], message: "Enter 1–3650 days" });
  });

const fileTypes = z
  .string()
  .max(200)
  .transform((s) => [...new Set(s.split(/[,\s]+/).map((t) => t.trim().toLowerCase().replace(/^\./, "")).filter((t) => /^[a-z0-9]{1,10}$/.test(t)))]);

export const assignmentSchema = z
  .object({
    courseId: uuid,
    assignmentId: z.union([uuid, z.literal("")]).optional().default(""),
    title: z.string().trim().min(3, "At least 3 characters").max(160),
    instructions: z.string().max(20_000),
    lessonId: z.union([uuid, z.literal("")]).optional().default(""),
    dueAt: z.string().optional().default(""),
    timezone: z.string().refine(isValidTimeZone, "Unknown time zone"),
    maxScore: z.coerce.number().int().min(1).max(1000),
    allowedFileTypes: fileTypes,
    maxFileMb: z.coerce.number().min(1).max(50),
    allowText: bool,
    allowLate: bool,
    allowResubmission: bool,
    published: bool,
  })
  .transform((v, ctx) => {
    let dueIso: string | null = null;
    if (v.dueAt) {
      dueIso = zonedLocalToUtcIso(v.dueAt, v.timezone);
      if (!dueIso) {
        ctx.addIssue({ code: "custom", path: ["dueAt"], message: "Invalid date" });
        return z.NEVER;
      }
    }
    if (v.allowedFileTypes.length === 0 && !v.allowText) {
      ctx.addIssue({ code: "custom", path: ["allowedFileTypes"], message: "Allow text answers or at least one file type" });
      return z.NEVER;
    }
    return { ...v, dueIso, maxFileBytes: Math.round(v.maxFileMb * 1024 * 1024) };
  });

export const quizSettingsSchema = z.object({
  courseId: uuid,
  quizId: z.union([uuid, z.literal("")]).optional().default(""),
  title: z.string().trim().min(3, "At least 3 characters").max(160),
  instructions: z.string().max(5000),
  lessonId: z.union([uuid, z.literal("")]).optional().default(""),
  timeLimitMinutes: z
    .string()
    .optional()
    .default("")
    .transform((v) => (v.trim() === "" ? null : Number(v)))
    .pipe(z.number().int().min(1).max(240).nullable()),
  passPercentage: z.coerce.number().int().min(0).max(100),
  maxAttempts: z
    .string()
    .optional()
    .default("")
    .transform((v) => (v.trim() === "" ? null : Number(v)))
    .pipe(z.number().int().min(1).max(100).nullable()),
  shuffle: bool,
  published: bool,
});

export const OPTION_IDS = ["a", "b", "c", "d", "e", "f"] as const;

export const questionSchema = z
  .object({
    courseId: uuid,
    quizId: uuid,
    questionId: z.union([uuid, z.literal("")]).optional().default(""),
    type: z.enum(["single", "multiple", "true_false"]),
    prompt: z.string().trim().min(1, "Enter the question").max(5000),
    options: z.array(z.string().max(2000)).max(6),
    correct: z.array(z.enum(OPTION_IDS)),
    explanation: z.string().max(5000).optional().default(""),
    points: z.coerce.number().int().min(0).max(100),
  })
  .transform((v, ctx) => {
    const options =
      v.type === "true_false"
        ? [
            { id: "a", text: "True" },
            { id: "b", text: "False" },
          ]
        : v.options
            .map((text, i) => ({ id: OPTION_IDS[i], text: text.trim() }))
            .filter((o) => o.text !== "");
    if (options.length < 2) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "Add at least two options" });
      return z.NEVER;
    }
    const valid = new Set(options.map((o) => o.id));
    const correct = [...new Set(v.correct)].filter((c) => valid.has(c));
    if (correct.length === 0) {
      ctx.addIssue({ code: "custom", path: ["correct"], message: "Mark the correct answer" });
      return z.NEVER;
    }
    if (v.type !== "multiple" && correct.length > 1) {
      ctx.addIssue({ code: "custom", path: ["correct"], message: "Single-answer questions have one correct option" });
      return z.NEVER;
    }
    return { ...v, options, correct };
  });

export const liveClassSchema = z
  .object({
    liveClassId: z.union([uuid, z.literal("")]).optional().default(""),
    courseId: uuid,
    title: z.string().trim().min(3, "At least 3 characters").max(160),
    description: z.string().max(5000),
    startsAt: z.string().min(1, "Choose a start time"),
    durationMinutes: z.coerce.number().int().min(15).max(720),
    timezone: z.string().refine(isValidTimeZone, "Unknown time zone"),
    provider: z.enum(["zoom", "google_meet", "teams", "other"]),
    meetingUrl: z.string().trim().regex(/^https:\/\/\S+$/, "Use a full https:// meeting link").max(1000),
  })
  .transform((v, ctx) => {
    const start = zonedLocalToUtcIso(v.startsAt, v.timezone);
    if (!start) {
      ctx.addIssue({ code: "custom", path: ["startsAt"], message: "Invalid date" });
      return z.NEVER;
    }
    const end = new Date(new Date(start).getTime() + v.durationMinutes * 60_000).toISOString();
    return { ...v, startIso: start, endIso: end };
  });

export type FieldErrors = Record<string, string[] | undefined>;
export type ActionState = { status: "idle" | "error" | "success"; message?: string; fieldErrors?: FieldErrors };
export const IDLE: ActionState = { status: "idle" };
