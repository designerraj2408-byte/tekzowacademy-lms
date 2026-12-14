import { describe, expect, it } from "vitest";
import {
  lessonUpdateSchema,
  linesToList,
  minorToRupeesInput,
  pricingSchema,
  questionSchema,
  rupeesToMinor,
  utcIsoToZonedLocal,
  zonedLocalToUtcIso,
} from "@/features/teaching/schemas";

const C = "11111111-1111-4111-8111-111111111111";
const L = "22222222-2222-4222-8222-222222222222";

describe("linesToList", () => {
  it("trims, strips bullets, dedupes, skips blanks", () => {
    expect(linesToList("- Build apps\n\n* Build apps\n  • Ship code  \r\n")).toEqual(["Build apps", "Ship code"]);
  });
});

describe("money", () => {
  it("parses rupees to paise", () => {
    expect(rupeesToMinor("1,499.5")).toBe(149950);
    expect(rupeesToMinor("₹ 999")).toBe(99900);
    expect(rupeesToMinor("0")).toBe(0);
    expect(rupeesToMinor("")).toBeNull();
    expect(rupeesToMinor("12.345")).toBeNaN();
    expect(rupeesToMinor("-5")).toBeNaN();
  });
  it("formats paise for inputs", () => {
    expect(minorToRupeesInput(149950)).toBe("1499.50");
    expect(minorToRupeesInput(99900)).toBe("999");
    expect(minorToRupeesInput(null)).toBe("");
  });
  it("pricing schema rejects sale above price and bad validity", () => {
    const base = { courseId: C, accessType: "lifetime" };
    expect(pricingSchema.safeParse({ ...base, price: "999", salePrice: "1999" }).success).toBe(false);
    expect(pricingSchema.safeParse({ ...base, price: "abc" }).success).toBe(false);
    expect(pricingSchema.safeParse({ courseId: C, accessType: "fixed_validity", price: "10", validityDays: "" }).success).toBe(false);
    expect(pricingSchema.safeParse({ courseId: C, accessType: "fixed_validity", price: "10", validityDays: "365" }).success).toBe(true);
  });
});

describe("time zones", () => {
  it("converts wall time to UTC and back", () => {
    expect(zonedLocalToUtcIso("2026-12-20T18:30", "Asia/Kolkata")).toBe("2026-12-20T13:00:00.000Z");
    expect(zonedLocalToUtcIso("2026-07-01T09:00", "America/New_York")).toBe("2026-07-01T13:00:00.000Z");
    expect(zonedLocalToUtcIso("2026-01-15T09:00", "America/New_York")).toBe("2026-01-15T14:00:00.000Z");
    expect(utcIsoToZonedLocal("2026-12-20T13:00:00.000Z", "Asia/Kolkata")).toBe("2026-12-20T18:30");
  });
  it("rejects bad input", () => {
    expect(zonedLocalToUtcIso("20/12/2026", "Asia/Kolkata")).toBeNull();
    expect(zonedLocalToUtcIso("2026-12-20T18:30", "Mars/Base")).toBeNull();
  });
});

describe("lesson schema", () => {
  const base = { courseId: C, lessonId: L, title: "Intro", isPreview: "", isRequired: "on" };
  it("extracts a YouTube id", () => {
    const r = lessonUpdateSchema.safeParse({ ...base, lessonType: "video", videoUrl: "https://youtu.be/dQw4w9WgXcQ", published: "on" });
    expect(r.success && r.data.videoId).toBe("dQw4w9WgXcQ");
  });
  it("requires a video to publish a video lesson", () => {
    expect(lessonUpdateSchema.safeParse({ ...base, lessonType: "video", published: "on" }).success).toBe(false);
    expect(lessonUpdateSchema.safeParse({ ...base, lessonType: "video", published: "" }).success).toBe(true);
  });
  it("rejects non-https embeds", () => {
    expect(lessonUpdateSchema.safeParse({ ...base, lessonType: "embed", embedUrl: "http://x.y", published: "" }).success).toBe(false);
  });
});

describe("question schema", () => {
  const base = { courseId: C, quizId: L, prompt: "Q?", points: "1" };
  it("builds options and validates the key", () => {
    const r = questionSchema.safeParse({ ...base, type: "multiple", options: ["A", "", "C"], correct: ["a", "b"] });
    // "b" was blank so it is dropped; only "a" remains correct
    expect(r.success && r.data.options.map((o) => o.id)).toEqual(["a", "c"]);
    expect(r.success && r.data.correct).toEqual(["a"]);
  });
  it("single choice allows one answer; true/false gets fixed options", () => {
    expect(questionSchema.safeParse({ ...base, type: "single", options: ["A", "B"], correct: ["a", "b"] }).success).toBe(false);
    const tf = questionSchema.safeParse({ ...base, type: "true_false", options: [], correct: ["b"] });
    expect(tf.success && tf.data.options).toEqual([
      { id: "a", text: "True" },
      { id: "b", text: "False" },
    ]);
  });
  it("needs two options and a correct answer", () => {
    expect(questionSchema.safeParse({ ...base, type: "single", options: ["A"], correct: ["a"] }).success).toBe(false);
    expect(questionSchema.safeParse({ ...base, type: "single", options: ["A", "B"], correct: [] }).success).toBe(false);
  });
});
