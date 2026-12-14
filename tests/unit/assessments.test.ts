import { describe, expect, it } from "vitest";
import { checkFile, fileExtension, safeFileName } from "@/features/assessments/files";
import { isAnswerCorrect, parseSafeQuestions, sanitizeAnswers, type SafeQuestion } from "@/features/assessments/quiz";

const qs: SafeQuestion[] = [
  { id: "11111111-1111-4111-8111-111111111111", type: "single", prompt: "Q1", options: [{ id: "a", text: "A" }, { id: "b", text: "B" }], points: 1 },
  { id: "22222222-2222-4222-8222-222222222222", type: "multiple", prompt: "Q2", options: [{ id: "a", text: "A" }, { id: "c", text: "C" }], points: 2 },
];

describe("sanitizeAnswers", () => {
  it("drops unknown questions/options and caps single choice", () => {
    const out = sanitizeAnswers(qs, {
      [qs[0].id]: ["a", "b"],
      [qs[1].id]: ["a", "zzz", "c", "a"],
      "not-a-question": ["a"],
    });
    expect(out).toEqual({ [qs[0].id]: ["a"], [qs[1].id]: ["a", "c"] });
  });
  it("ignores non-object input", () => {
    expect(sanitizeAnswers(qs, ["a"])).toEqual({});
    expect(sanitizeAnswers(qs, null)).toEqual({});
  });
});

describe("isAnswerCorrect", () => {
  it("exact set match only", () => {
    expect(isAnswerCorrect(["c", "a"], ["a", "c"])).toBe(true);
    expect(isAnswerCorrect(["a"], ["a", "c"])).toBe(false);
    expect(isAnswerCorrect(["a", "b", "c"], ["a", "c"])).toBe(false);
    expect(isAnswerCorrect(undefined, ["a"])).toBe(false);
    expect(isAnswerCorrect([], [])).toBe(false);
  });
});

describe("parseSafeQuestions", () => {
  it("strips nothing it doesn't know and rejects malformed payloads", () => {
    expect(parseSafeQuestions([{ ...qs[0], correct: ["a"] }])[0]).not.toHaveProperty("correct");
    expect(parseSafeQuestions("bad")).toEqual([]);
  });
});

describe("file rules", () => {
  const rules = { allowedTypes: ["pdf", ".ZIP"], maxBytes: 1024 * 1024 };
  it("checks extension and size", () => {
    expect(checkFile({ name: "Report.PDF", size: 1000 }, rules)).toEqual({ ok: true });
    expect(checkFile({ name: "a.zip", size: 10 }, rules).ok).toBe(true);
    expect(checkFile({ name: "a.exe", size: 10 }, rules).ok).toBe(false);
    expect(checkFile({ name: "noext", size: 10 }, rules).ok).toBe(false);
    expect(checkFile({ name: "a.pdf", size: 2 * 1024 * 1024 }, rules).ok).toBe(false);
    expect(checkFile({ name: "a.pdf", size: 0 }, rules).ok).toBe(false);
  });
  it("makes safe names", () => {
    expect(safeFileName("../../etc/pass wd.pdf")).toBe("pass_wd.pdf");
    expect(safeFileName("C:\\x\\..hidden.txt")).toBe("hidden.txt");
    expect(fileExtension("a.tar.gz")).toBe("gz");
  });
});
